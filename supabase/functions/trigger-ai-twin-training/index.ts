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

    const requestBody = await req.json();
    console.log(
      "Training trigger request:",
      JSON.stringify(requestBody, null, 2),
    );

    const { username, imageUrls, teamId } = requestBody;

    if (
      !username ||
      !imageUrls ||
      !Array.isArray(imageUrls) ||
      imageUrls.length === 0
    ) {
      return new Response(
        JSON.stringify({
          error: "Username and imageUrls array are required",
          received: {
            username: !!username,
            imageUrls: Array.isArray(imageUrls)
              ? imageUrls.length
              : "not array",
          },
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Validate PICA environment variables
    const picaSecretKey = Deno.env.get("PICA_SECRET_KEY");
    const picaMakeConnectionKey = Deno.env.get("PICA_MAKE_CONNECTION_KEY");

    if (!picaSecretKey || !picaMakeConnectionKey) {
      console.error("Missing PICA environment variables:", {
        PICA_SECRET_KEY: picaSecretKey ? "✓ Found" : "✗ Missing",
        PICA_MAKE_CONNECTION_KEY: picaMakeConnectionKey
          ? "✓ Found"
          : "✗ Missing",
      });
      return new Response(
        JSON.stringify({
          error:
            "PICA integration not configured. Missing environment variables.",
          code: "MISSING_PICA_KEYS",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log("PICA environment variables validated successfully");

    // First, get the Make hooks using Pica passthrough API
    const hooksUrl = `https://api.picaos.com/v1/passthrough/api/v2/hooks?teamId=${encodeURIComponent(teamId || "4")}`;

    console.log("Calling Pica passthrough API to get Make hooks:", hooksUrl);

    const hooksResponse = await fetch(hooksUrl, {
      method: "GET",
      headers: {
        "x-pica-secret": picaSecretKey,
        "x-pica-connection-key": picaMakeConnectionKey,
        "x-pica-action-id": "conn_mod_def::GDAIBtmh9rY::g7OjM78DQdGydnhKPmRJFA",
      },
    });

    console.log("Pica hooks response status:", hooksResponse.status);
    console.log(
      "Pica hooks response headers:",
      Object.fromEntries(hooksResponse.headers.entries()),
    );

    if (!hooksResponse.ok) {
      const errorText = await hooksResponse.text();
      console.error("Pica hooks API error:", {
        status: hooksResponse.status,
        statusText: hooksResponse.statusText,
        body: errorText,
      });

      return new Response(
        JSON.stringify({
          error: "Failed to retrieve Make hooks via Pica passthrough",
          code: "PICA_HOOKS_ERROR",
          status: hooksResponse.status,
          details: errorText,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const hooksData = await hooksResponse.json();
    console.log("Make hooks retrieved:", JSON.stringify(hooksData, null, 2));

    // Prepare the training payload in the final Tempo Labs format (NO webhook)
    const trainingPayload = {
      input_images: imageUrls,
      username: username,
      success_message: `✅ Photos uploaded! Your AI twin is now training. Please wait 10–15 min and use '${username}' to prompt.`,
    };

    console.log(
      "Sending training payload to Make webhook:",
      JSON.stringify(trainingPayload, null, 2),
    );

    // Send the training payload to the Make webhook
    const webhookResponse = await fetch(
      "https://hook.us2.make.com/kw1wminlig6lt3xd54j48ljhs699jp5e",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(trainingPayload),
      },
    );

    console.log("Make webhook response status:", webhookResponse.status);
    console.log(
      "Make webhook response headers:",
      Object.fromEntries(webhookResponse.headers.entries()),
    );

    if (!webhookResponse.ok) {
      const errorText = await webhookResponse.text();
      console.error("Make webhook error:", {
        status: webhookResponse.status,
        statusText: webhookResponse.statusText,
        body: errorText,
      });

      return new Response(
        JSON.stringify({
          error: "Failed to trigger AI twin training via Make webhook",
          code: "WEBHOOK_ERROR",
          status: webhookResponse.status,
          details: errorText,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const webhookResult = await webhookResponse.json();
    console.log(
      "Make webhook response:",
      JSON.stringify(webhookResult, null, 2),
    );

    // Store training info in database
    const { error: dbError } = await supabase.from("ai_results").insert({
      user_id: user.id,
      generator_type: "ai-twin",
      prompt: `AI Twin training for ${username}`,
      result_url: null,
      status: "processing",
      metadata: {
        username,
        imageUrls,
        training_payload: trainingPayload,
        webhook_response: webhookResult,
        pica_hooks: hooksData,
      },
    });

    if (dbError) {
      console.error("Database error:", dbError);
      // Don't fail the request if database insert fails
    }

    console.log(`AI Twin training triggered successfully for user: ${user.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Your AI Twin training has been started. Use '${username}' in your prompts!`,
        username,
        training_payload: trainingPayload,
        webhook_result: webhookResult,
        hooks_data: hooksData,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    console.error("Error in trigger-ai-twin-training function:", error);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        details: error.message,
        code: "INTERNAL_ERROR",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
