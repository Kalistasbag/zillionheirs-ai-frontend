import { NextRequest, NextResponse } from "next/server";
import Replicate from "replicate";
import { createClient } from "@supabase/supabase-js";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

// Handle CORS preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    // Extract JWT token from Authorization header
    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        {
          status: "error",
          message: "Missing authentication token",
        },
        { status: 401 },
      );
    }

    // Create Supabase client with service role key for server-side operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!, // Use service role key
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    // Validate the JWT token
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      console.error("Authentication error:", authError);
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid authentication token",
        },
        { status: 401 },
      );
    }

    const { prompt, userId } = await request.json();

    if (!prompt) {
      return NextResponse.json(
        {
          status: "error",
          message: "Prompt is required",
        },
        { status: 400 },
      );
    }

    if (!process.env.REPLICATE_API_TOKEN) {
      console.error("Replicate API token not configured");
      return NextResponse.json(
        {
          status: "error",
          message: "Replicate API token not configured",
        },
        { status: 500 },
      );
    }

    console.log("Starting video generation with prompt:", prompt);

    // Store initial record in ai_results table
    const { data: aiResult, error: dbError } = await supabase
      .from("ai_results")
      .insert({
        user_id: user.id, // Use authenticated user's ID
        generator_type: "video_generator",
        prompt: prompt,
        model_used: "google/veo-3-fast",
        status: "processing",
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      return NextResponse.json(
        {
          status: "error",
          message: "Failed to store generation request in database",
        },
        { status: 500 },
      );
    }

    console.log("Database record created:", aiResult.id);

    try {
      // Create prediction using Veo-3-Fast model
      console.log("Creating Replicate prediction with Veo-3-Fast model...");
      const prediction = await replicate.predictions.create({
        model: "google/veo-3-fast",
        input: { prompt },
      });

      console.log("Initial prediction:", prediction);

      if (prediction?.error) {
        throw new Error(`Replicate prediction error: ${prediction.error}`);
      }

      // Wait for completion by polling the prediction status
      let finalPrediction = prediction;
      let attempts = 0;
      const maxAttempts = 150; // 5 minutes max (150 * 2 seconds)

      while (
        finalPrediction.status !== "succeeded" &&
        finalPrediction.status !== "failed" &&
        attempts < maxAttempts
      ) {
        await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait 2 seconds
        finalPrediction = await replicate.predictions.get(prediction.id);
        attempts++;
        console.log(
          `Prediction status (attempt ${attempts}):`,
          finalPrediction.status,
        );
      }

      if (finalPrediction.status === "failed") {
        throw new Error(
          `Video generation failed: ${finalPrediction.error || "Unknown error"}`,
        );
      }

      if (finalPrediction.status !== "succeeded") {
        throw new Error("Video generation timed out");
      }

      console.log("Final prediction output:", finalPrediction.output);

      // Extract video URL from the output
      const videoUrl = Array.isArray(finalPrediction.output)
        ? finalPrediction.output[0]
        : finalPrediction.output;

      if (!videoUrl) {
        throw new Error("No video URL found in prediction output");
      }

      // Update record with successful result
      const { error: updateError } = await supabase
        .from("ai_results")
        .update({
          result_url: videoUrl,
          status: "completed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", aiResult.id);

      if (updateError) {
        console.error("Update error:", updateError);
      }

      console.log("Video generation completed successfully");

      return NextResponse.json({
        status: "success",
        video_url: videoUrl,
        videoUrl: videoUrl, // Keep backward compatibility with frontend
        model_used: "google/veo-3-fast",
        created_at: aiResult.created_at,
        prompt: prompt,
      });
    } catch (replicateError) {
      console.error(
        "Replicate generation failed:",
        replicateError?.response?.data ||
          replicateError.message ||
          replicateError,
      );

      // Update database record with error status
      await supabase
        .from("ai_results")
        .update({
          status: "failed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", aiResult.id);

      return NextResponse.json(
        {
          status: "error",
          message:
            replicateError?.response?.data ||
            replicateError.message ||
            "Unexpected error while generating video",
        },
        { status: 500 },
      );
    }
  } catch (error) {
    console.error("General error in video generation:", error);
    return NextResponse.json(
      {
        status: "error",
        message: `Video generation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    );
  }
}
