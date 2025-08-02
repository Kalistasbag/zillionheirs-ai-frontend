import { NextRequest, NextResponse } from "next/server";
import Replicate from "replicate";
import { supabase } from "../../../../supabase/supabase";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

export async function POST(request: NextRequest) {
  try {
    const { prompt, userId } = await request.json();

    if (!prompt) {
      return NextResponse.json(
        { error: "Business description prompt is required" },
        { status: 400 },
      );
    }

    if (!process.env.REPLICATE_API_TOKEN) {
      return NextResponse.json(
        { error: "Replicate API token not configured" },
        { status: 500 },
      );
    }

    // Store initial record
    const { data: aiResult, error: dbError } = await supabase
      .from("ai_results")
      .insert({
        user_id: userId,
        generator_type: "logo",
        prompt: prompt,
        model_used: "stability-ai/sdxl",
        status: "processing",
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      return NextResponse.json(
        { error: "Failed to store generation request" },
        { status: 500 },
      );
    }

    // Generate logo using SDXL with logo-specific prompt enhancement
    const enhancedPrompt = `professional logo design, ${prompt}, clean vector style, minimalist, brandable, high resolution, transparent background, corporate identity`;

    const output = await replicate.run(
      "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
      {
        input: {
          prompt: enhancedPrompt,
          width: 1024,
          height: 1024,
          num_outputs: 1,
          guidance_scale: 7.5,
          num_inference_steps: 50,
          scheduler: "K_EULER",
          negative_prompt:
            "blurry, low quality, pixelated, cluttered, busy, complex, photorealistic, 3d render",
        },
      },
    );

    const logoUrl = Array.isArray(output) ? output[0] : output;

    // Update record with result
    const { error: updateError } = await supabase
      .from("ai_results")
      .update({
        result_url: logoUrl,
        status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", aiResult.id);

    if (updateError) {
      console.error("Update error:", updateError);
    }

    return NextResponse.json({
      status: "completed",
      result_url: logoUrl,
      model_used: "stability-ai/sdxl",
      created_at: aiResult.created_at,
    });
  } catch (error) {
    console.error("Error generating logo:", error);
    return NextResponse.json(
      { error: "Failed to generate logo" },
      { status: 500 },
    );
  }
}
