import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "@shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      },
    );

    // Get the authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Payment requirement removed - all users can access AI twin training
    console.log(`Starting AI twin training for user: ${user.id}`);

    // Check if user exists in database
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (userError) {
      console.error("User lookup error:", userError);
      // Create user if doesn't exist
      const { error: createError } = await supabase
        .from("users")
        .insert({ user_id: user.id, email: user.email })
        .single();

      if (createError) {
        console.error("User creation error:", createError);
        return new Response(
          JSON.stringify({
            error: "Failed to initialize user account. Please try again.",
            details: createError.message,
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
    }

    const requestBody = await req.json();
    console.log("Training request body:", JSON.stringify(requestBody, null, 2));

    const {
      username,
      zipUrl,
      prompt,
      ratio,
      dimensions,
      userId,
      trainingImages,
    } = requestBody;

    if (!username || !zipUrl) {
      console.error("Missing required fields:", {
        username: !!username,
        zipUrl: !!zipUrl,
      });
      return new Response(
        JSON.stringify({
          error: "Username and zipUrl are required",
          received: { username: !!username, zipUrl: !!zipUrl },
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Verify the ZIP URL is accessible
    console.log("Verifying ZIP URL accessibility:", zipUrl);
    try {
      const zipVerifyResponse = await fetch(zipUrl, { method: "HEAD" });
      if (!zipVerifyResponse.ok) {
        console.error("ZIP URL not accessible:", {
          status: zipVerifyResponse.status,
          statusText: zipVerifyResponse.statusText,
          url: zipUrl,
        });
        return new Response(
          JSON.stringify({
            error:
              "Uploaded ZIP file is not accessible. Please re-upload your file.",
            code: "ZIP_NOT_ACCESSIBLE",
            details: {
              status: zipVerifyResponse.status,
              statusText: zipVerifyResponse.statusText,
            },
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      console.log("ZIP URL verification successful");
    } catch (zipError: any) {
      console.error("ZIP URL verification failed:", zipError);
      return new Response(
        JSON.stringify({
          error:
            "Failed to verify uploaded ZIP file. Please re-upload your file.",
          code: "ZIP_VERIFICATION_FAILED",
          details: zipError.message,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Validate REPLICATE_API_TOKEN - Check both possible names
    const replicateToken =
      Deno.env.get("REPLICATE_API_TOKEN") ||
      Deno.env.get("REPLICATE_AI_TWIN_TOKEN");
    const tokenSource = Deno.env.get("REPLICATE_API_TOKEN")
      ? "REPLICATE_API_TOKEN"
      : "REPLICATE_AI_TWIN_TOKEN";

    console.log("Token validation:", {
      REPLICATE_API_TOKEN: Deno.env.get("REPLICATE_API_TOKEN")
        ? "✓ Found"
        : "✗ Missing",
      REPLICATE_AI_TWIN_TOKEN: Deno.env.get("REPLICATE_AI_TWIN_TOKEN")
        ? "✓ Found"
        : "✗ Missing",
      usingToken: tokenSource,
    });

    if (!replicateToken) {
      console.error(
        "No Replicate API token found in environment (checked both REPLICATE_API_TOKEN and REPLICATE_AI_TWIN_TOKEN)",
      );
      return new Response(
        JSON.stringify({
          error:
            "AI training service not configured. Please set REPLICATE_API_TOKEN or REPLICATE_AI_TWIN_TOKEN environment variable.",
          code: "MISSING_API_TOKEN",
          details:
            "Neither REPLICATE_API_TOKEN nor REPLICATE_AI_TWIN_TOKEN found in environment",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log(`Using Replicate token from ${tokenSource}`);

    // Prepare training payload
    const trainingPayload = {
      version:
        "ostris/flux-dev-lora-trainer:e440909d3512c31646ee2e0c7d6f6f4923224863a6a10c494606e79fb5844497",
      input: {
        steps: 1000,
        lora_rank: 16,
        optimizer: "adamw8bit",
        batch_size: 1,
        resolution: "512,768,1024",
        autocaption: true,
        input_images: zipUrl,
        trigger_word: username,
        learning_rate: 0.0004,
        wandb_project: "flux_train_replicate",
        wandb_save_interval: 100,
        caption_dropout_rate: 0.05,
        cache_latents_to_disk: false,
        wandb_sample_interval: 100,
      },
      destination: `${user.id}/${username}`,
    };

    console.log(
      "Sending training request to Replicate:",
      JSON.stringify(trainingPayload, null, 2),
    );

    // Call Replicate API to start training
    const replicateResponse = await fetch(
      "https://api.replicate.com/v1/trainings",
      {
        method: "POST",
        headers: {
          Authorization: `Token ${replicateToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(trainingPayload),
      },
    );

    console.log("Replicate response status:", replicateResponse.status);
    console.log(
      "Replicate response headers:",
      Object.fromEntries(replicateResponse.headers.entries()),
    );

    if (!replicateResponse.ok) {
      const errorText = await replicateResponse.text();
      console.error("Replicate API error response:", {
        status: replicateResponse.status,
        statusText: replicateResponse.statusText,
        body: errorText,
      });

      let errorMessage = "Failed to start AI training";
      let errorCode = "REPLICATE_ERROR";

      try {
        const errorData = JSON.parse(errorText);
        if (errorData.detail) {
          errorMessage = errorData.detail;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        }
      } catch (e) {
        console.log("Could not parse error response as JSON");
      }

      if (replicateResponse.status === 401) {
        errorMessage =
          "AI training service authentication failed. Please contact support.";
        errorCode = "AUTH_ERROR";
      } else if (replicateResponse.status === 402) {
        errorMessage =
          "AI training service payment required. Please contact support.";
        errorCode = "PAYMENT_ERROR";
      } else if (replicateResponse.status === 429) {
        errorMessage =
          "AI training service is busy. Please try again in a few minutes.";
        errorCode = "RATE_LIMIT";
      }

      return new Response(
        JSON.stringify({
          error: errorMessage,
          code: errorCode,
          status: replicateResponse.status,
          details: errorText,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const trainingData = await replicateResponse.json();
    console.log(
      "Replicate training response:",
      JSON.stringify(trainingData, null, 2),
    );

    const trainingId = trainingData.id;

    if (!trainingId) {
      console.error("No training ID received from Replicate");
      return new Response(
        JSON.stringify({
          error: "Invalid response from AI training service",
          code: "NO_TRAINING_ID",
          details: trainingData,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Store training info in database
    const { error: dbError } = await supabase.from("ai_results").insert({
      user_id: user.id,
      generator_type: "ai-twin",
      prompt: `AI Twin training for ${username}`,
      result_url: null,
      status: "processing",
      metadata: {
        training_id: trainingId,
        username,
        zipUrl,
        ratio,
        dimensions,
        replicate_response: trainingData,
      },
    });

    if (dbError) {
      console.error("Database error:", dbError);
      return new Response(
        JSON.stringify({
          error: "Failed to save training record",
          code: "DATABASE_ERROR",
          details: dbError.message,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log(`Training started successfully with ID: ${trainingId}`);

    return new Response(
      JSON.stringify({
        training_id: trainingId,
        status: "started",
        message: "Training started successfully",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    console.error("Error in train-ai-twin function:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
