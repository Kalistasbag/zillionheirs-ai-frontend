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

    const url = new URL(req.url);
    const trainingId = url.searchParams.get("id");

    if (!trainingId) {
      return new Response(
        JSON.stringify({ error: "Training ID is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log(`Checking training status for ID: ${trainingId}`);

    // Check training status with Replicate - Check both possible token names
    const replicateToken =
      Deno.env.get("REPLICATE_API_TOKEN") ||
      Deno.env.get("REPLICATE_AI_TWIN_TOKEN");

    if (!replicateToken) {
      console.error("No Replicate API token found");
      return new Response(
        JSON.stringify({
          error: "AI training service not configured",
          details:
            "Neither REPLICATE_API_TOKEN nor REPLICATE_AI_TWIN_TOKEN found",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const replicateResponse = await fetch(
      `https://api.replicate.com/v1/trainings/${trainingId}`,
      {
        headers: {
          Authorization: `Token ${replicateToken}`,
        },
      },
    );

    console.log("Replicate status check response:", replicateResponse.status);

    if (!replicateResponse.ok) {
      const errorText = await replicateResponse.text();
      console.error("Replicate status check error:", {
        status: replicateResponse.status,
        statusText: replicateResponse.statusText,
        body: errorText,
      });

      return new Response(
        JSON.stringify({
          error: "Failed to check training status",
          details: errorText,
          status: replicateResponse.status,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const trainingData = await replicateResponse.json();
    console.log("Training status data:", JSON.stringify(trainingData, null, 2));

    const status = trainingData.status;

    // Update database if training is complete
    if (status === "succeeded" || status === "failed") {
      console.log(`Training ${status} for ID: ${trainingId}`);

      const { error: updateError } = await supabase
        .from("ai_results")
        .update({
          status: status === "succeeded" ? "completed" : "failed",
          result_url: trainingData.output?.version || null,
          metadata: {
            ...trainingData,
          },
        })
        .eq("user_id", user.id)
        .eq("metadata->>training_id", trainingId);

      if (updateError) {
        console.error("Database update error:", updateError);
      } else {
        console.log("Database updated successfully for training:", trainingId);
      }
    }

    return new Response(
      JSON.stringify({
        status,
        output: trainingData.output,
        error: trainingData.error,
        logs: trainingData.logs,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    console.error("Error in check-training-status function:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
