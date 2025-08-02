import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../../../../supabase/server";
import { Database } from "@/types/supabase";

export async function POST(request: NextRequest) {
  console.log("=== IMAGE GENERATION API ROUTE STARTED ===");

  try {
    // 1. Validate environment variables
    console.log("1. Checking environment variables...");

    const MAKE_WEBHOOK_URL =
      "https://hook.us2.make.com/q8beus5kpa1nj2sjfqwz8wqcv837c0i4";
    const MAKE_API_KEY = process.env.MAKE_API_KEY;

    if (!MAKE_WEBHOOK_URL) {
      console.error("❌ MAKE_WEBHOOK_URL environment variable missing");
      return NextResponse.json(
        {
          error:
            "Make webhook configuration is missing. Please check your environment variables.",
        },
        { status: 500 },
      );
    }
    console.log("✅ Make webhook URL is configured");

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("❌ Supabase environment variables missing:", {
        hasUrl: !!supabaseUrl,
        hasKey: !!supabaseAnonKey,
      });
      return NextResponse.json(
        {
          error:
            "Supabase configuration is missing. Please check your environment variables.",
        },
        { status: 500 },
      );
    }
    console.log("✅ Supabase environment variables are present");

    // 2. Initialize Supabase clients
    console.log("2. Initializing Supabase clients...");

    // Initialize both server and regular Supabase clients
    const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
    const supabaseServer = await createServerClient();
    console.log("✅ Supabase clients initialized");

    // 3. Parse request body
    console.log("3. Parsing request body...");
    const { prompt, userId, aspectRatio, width, height } = await request.json();
    console.log("Request data:", {
      prompt: prompt?.substring(0, 100) + "...",
      userId,
      aspectRatio,
      width,
      height,
    });

    // 4. Check for valid user session and get authenticated user ID
    console.log("4. Checking user authentication...");
    let validUserId = null;
    let authenticatedUser = null;

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabaseServer.auth.getSession();

      if (sessionError) {
        console.error("❌ Session error:", sessionError);
        return NextResponse.json(
          {
            error: "Authentication failed. Please sign in to generate images.",
          },
          { status: 401 },
        );
      } else if (session?.user?.id) {
        validUserId = session.user.id; // This is the auth.uid()
        authenticatedUser = session.user;
        console.log("✅ Found authenticated user:", validUserId);
      } else {
        console.log("ℹ️ No authenticated session found");
        return NextResponse.json(
          {
            error:
              "Authentication required. Please sign in to generate images.",
          },
          { status: 401 },
        );
      }
    } catch (authError) {
      console.error("❌ Authentication check failed:", authError);
      return NextResponse.json(
        { error: "Authentication failed. Please try signing in again." },
        { status: 401 },
      );
    }

    console.log("✅ Using authenticated user ID:", validUserId);

    if (!prompt || prompt.trim().length === 0) {
      console.error("❌ Prompt is missing or empty");
      return NextResponse.json(
        { error: "Prompt is required and cannot be empty" },
        { status: 400 },
      );
    }
    console.log("✅ Prompt validation passed");

    // 6. Ensure user exists in database - create if not exists (using server client for RLS)
    console.log("6. Ensuring user exists in database...");

    // Use service role client for user management to bypass RLS
    const supabaseService = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );

    const { data: userExists, error: userCheckError } = await supabaseService
      .from("users")
      .select("user_id")
      .eq("user_id", validUserId)
      .single();

    if (userCheckError && userCheckError.code !== "PGRST116") {
      // PGRST116 is "not found" error
      console.error("❌ Error checking if user exists:", userCheckError);
      return NextResponse.json(
        { error: `Failed to verify user: ${userCheckError.message}` },
        { status: 500 },
      );
    }

    if (!userExists) {
      console.log("ℹ️ User does not exist, creating new user record...");

      // Create user data using the authenticated user's auth.uid()
      const newUserData = {
        id: validUserId, // This matches auth.uid()
        user_id: validUserId, // This also matches auth.uid() for the foreign key
        token_identifier: authenticatedUser.id, // Use the actual auth user ID
        email: authenticatedUser.email || null,
        name:
          authenticatedUser.user_metadata?.name ||
          authenticatedUser.user_metadata?.full_name ||
          null,
        full_name: authenticatedUser.user_metadata?.full_name || null,
        avatar_url: authenticatedUser.user_metadata?.avatar_url || null,
        credits: "100", // Default credits for new users
        subscription: "free", // Default subscription tier
      };

      console.log("Creating user with data:", {
        ...newUserData,
        token_identifier: "[REDACTED]",
      });

      // Use service role client to bypass RLS for user creation
      const { data: newUser, error: createUserError } = await supabaseService
        .from("users")
        .insert(newUserData)
        .select("user_id")
        .single();

      if (createUserError) {
        console.error("❌ Error creating user:", createUserError);
        console.error("Full error details:", {
          message: createUserError.message,
          details: createUserError.details,
          hint: createUserError.hint,
          code: createUserError.code,
        });
        return NextResponse.json(
          {
            error: `Failed to create user account. Please try again or contact support.`,
            details: createUserError.message,
          },
          { status: 500 },
        );
      }

      console.log("✅ Created new user:", newUser.user_id);
    } else {
      console.log("✅ User exists in database:", validUserId);
    }

    // 7. Store initial record in database using server client for RLS
    console.log("7. Storing initial record in database...");
    const insertData = {
      user_id: validUserId, // This matches the authenticated user's auth.uid()
      generator_type: "image",
      prompt: prompt.trim(),
      model_used: "make-webhook",
      status: "processing",
      metadata: {
        aspectRatio: aspectRatio,
        width: width,
        height: height,
      },
    };
    console.log("Insert data:", insertData);

    // Use server client to respect RLS policies
    const { data: aiResult, error: dbError } = await supabaseServer
      .from("ai_results")
      .insert(insertData)
      .select()
      .single();

    if (dbError) {
      console.error("❌ Database insert error:", {
        error: dbError,
        code: dbError.code,
        message: dbError.message,
        details: dbError.details,
        hint: dbError.hint,
      });
      return NextResponse.json(
        {
          error: `Failed to store generation request: ${dbError.message}`,
          details: dbError.details || "No additional details available",
        },
        { status: 500 },
      );
    }

    if (!aiResult) {
      console.error("❌ No data returned from insert operation");
      return NextResponse.json(
        { error: "Failed to store generation request: No data returned" },
        { status: 500 },
      );
    }

    console.log("✅ Initial record stored successfully:", { id: aiResult.id });

    // 8. Generate image using Make webhook
    console.log("8. Generating image with Make webhook...");

    // Enhanced prompt for clarity and single output with aspect ratio
    const dimensionText = width && height ? `${width}x${height}` : "1024x1024";
    const enhancedPrompt = `Return a single, high-quality, ${dimensionText} PNG image of ${prompt.trim()}. Return only the image file as the output, not metadata or text. No multiple images. Only one result.`;

    const makeRequestBody = {
      prompt: enhancedPrompt,
      output_type: "image",
      num_outputs: 1,
      ...(width &&
        height && {
          width: width,
          height: height,
          aspect_ratio: aspectRatio,
        }),
    };

    console.log("🚀 DETAILED Make webhook request:");
    console.log("   ✅ Webhook URL:", MAKE_WEBHOOK_URL);
    console.log("   ✅ Using API Key:", !!MAKE_API_KEY);
    console.log(
      "   📝 Request body:",
      JSON.stringify(makeRequestBody, null, 2),
    );
    console.log("   📝 Full prompt:", prompt.trim());
    console.log("   📝 Prompt length:", prompt.trim().length);
    console.log("   ⏰ Request timestamp:", new Date().toISOString());

    let makeResponse;
    try {
      console.log("⏳ Calling Make webhook...");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (MAKE_API_KEY) {
        headers["x-make-apikey"] = MAKE_API_KEY;
      }

      const response = await fetch(MAKE_WEBHOOK_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(makeRequestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Make webhook HTTP error:", {
          status: response.status,
          statusText: response.statusText,
          responseText: errorText.substring(0, 500),
        });
        throw new Error(
          `Make webhook request failed with status ${response.status}: ${response.statusText}`,
        );
      }

      // Check if response is JSON before parsing
      const contentType = response.headers.get("content-type");
      const responseText = await response.text();

      console.log("📥 Raw response details:");
      console.log("   Content-Type:", contentType);
      console.log("   Response length:", responseText.length);
      console.log("   First 200 chars:", responseText.substring(0, 200));

      // Try to parse as JSON first, regardless of content-type
      try {
        makeResponse = JSON.parse(responseText);
        console.log("✅ Successfully parsed JSON response");
      } catch (parseError) {
        console.log(
          "⚠️ JSON parse failed, attempting to extract URL from text...",
        );

        // Handle non-JSON responses by extracting URLs
        const urlRegex =
          /https?:\/\/[^\s<>"{}|\\^`\[\]]+\.(jpg|jpeg|png|gif|webp|bmp|tiff)/gi;
        const urlMatches = responseText.match(urlRegex);

        if (urlMatches && urlMatches.length > 0) {
          console.log("✅ Found URL in text response:", urlMatches[0]);
          makeResponse = { output: [urlMatches[0]] };
        } else {
          // Try a more general URL pattern
          const generalUrlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;
          const generalMatches = responseText.match(generalUrlRegex);

          if (generalMatches && generalMatches.length > 0) {
            console.log(
              "✅ Found general URL in text response:",
              generalMatches[0],
            );
            makeResponse = { output: [generalMatches[0]] };
          } else {
            console.error("❌ No valid URL found in response");
            console.error("   Response text:", responseText.substring(0, 500));
            throw new Error(
              `Make webhook returned invalid response format. Expected JSON or URL but got: ${responseText.substring(0, 200)}`,
            );
          }
        }
      }

      console.log("📥 DETAILED Make webhook response:");
      console.log("   Response timestamp:", new Date().toISOString());
      console.log("   Response status:", response.status);
      console.log("   Raw response:", makeResponse);
      console.log("   Response type:", typeof makeResponse);
      console.log("   Full JSON:", JSON.stringify(makeResponse, null, 2));
    } catch (makeError: any) {
      console.error("❌ DETAILED Make webhook error:");
      console.error("   Error message:", makeError.message);
      console.error("   Error name:", makeError.name);
      console.error(
        "   Full error object:",
        JSON.stringify(makeError, null, 2),
      );
      console.error("   Error stack:", makeError.stack);

      return NextResponse.json(
        {
          error: "Failed to generate image via Make webhook",
          details: makeError.message || "Unknown webhook error",
        },
        { status: 500 },
      );
    }

    console.log("🔍 Processing Make webhook response...");

    // Enhanced image URL extraction with priority for .output[0]
    let imageUrl = null;

    // First, try to extract from .output[0] (most common for Replicate models)
    if (
      makeResponse.output &&
      Array.isArray(makeResponse.output) &&
      makeResponse.output.length > 0
    ) {
      imageUrl = makeResponse.output[0];
      console.log("✅ Found image URL in .output[0]:", imageUrl);
    }
    // Fallback to other common response formats
    else if (makeResponse.image_url) {
      imageUrl = makeResponse.image_url;
      console.log("✅ Found image URL in .image_url:", imageUrl);
    }
    // Additional fallbacks
    else {
      imageUrl =
        makeResponse.image ||
        makeResponse.imageUrl ||
        makeResponse.result_url ||
        makeResponse.url;
      console.log("✅ Found image URL in fallback fields:", imageUrl);
    }

    // If the response is an array, get the first item
    if (Array.isArray(makeResponse) && makeResponse.length > 0) {
      const firstItem = makeResponse[0];
      imageUrl =
        firstItem.output?.[0] ||
        firstItem.image_url ||
        firstItem.image ||
        firstItem.imageUrl ||
        firstItem.result_url ||
        firstItem.url ||
        firstItem;
      console.log("✅ Found image URL in array response:", imageUrl);
    }

    // Handle nested response structures (like delivery-style objects)
    if (makeResponse.urls && makeResponse.urls.get) {
      console.log(
        "⚠️ Found delivery-style response, may need post-processing:",
        makeResponse.urls,
      );
      // This would typically require additional processing to extract the actual image URL
      // For now, we'll log it and continue with other extraction methods
    }

    console.log("📊 Enhanced Image URL extraction analysis:");
    console.log("   Extracted URL:", imageUrl);
    console.log("   URL type:", typeof imageUrl);
    console.log(
      "   URL length:",
      typeof imageUrl === "string" ? imageUrl.length : "N/A",
    );
    console.log(
      "   Is valid string:",
      typeof imageUrl === "string" && imageUrl.length > 0,
    );
    console.log("   Response structure analysis:");
    console.log(
      "     - Has .output array:",
      Array.isArray(makeResponse.output),
    );
    console.log(
      "     - Output array length:",
      makeResponse.output?.length || 0,
    );
    console.log("     - Has .image_url:", !!makeResponse.image_url);
    console.log("     - Has .urls object:", !!makeResponse.urls);
    console.log("     - Response is array:", Array.isArray(makeResponse));
    console.log(
      "     - Available keys:",
      typeof makeResponse === "object"
        ? Object.keys(makeResponse || {})
        : "N/A",
    );

    if (
      !imageUrl ||
      typeof imageUrl !== "string" ||
      imageUrl.trim().length === 0
    ) {
      console.error("❌ DETAILED Invalid image URL analysis:");
      console.error("   Received value:", imageUrl);
      console.error("   Value type:", typeof imageUrl);
      console.error("   Is null/undefined:", imageUrl == null);
      console.error("   Is empty string:", imageUrl === "");
      console.error(
        "   Full response structure:",
        JSON.stringify(makeResponse, null, 2),
      );
      console.error(
        "   Response keys (if object):",
        typeof makeResponse === "object"
          ? Object.keys(makeResponse || {})
          : "N/A",
      );

      return NextResponse.json(
        {
          error: "No image returned from Make webhook",
          details:
            "The Make webhook returned an empty or malformed response. Please check your webhook configuration and response format.",
        },
        { status: 500 },
      );
    }

    console.log(
      "✅ Image generated successfully:",
      imageUrl.substring(0, 100) + "...",
    );

    // 9. Update record with result using server client for RLS
    console.log("9. Updating record with result...");
    const updateData = {
      result_url: imageUrl,
      status: "completed",
      updated_at: new Date().toISOString(),
      metadata: {
        aspectRatio: aspectRatio,
        width: width,
        height: height,
      },
    };
    console.log("Update data:", updateData);

    const { error: updateError } = await supabaseServer
      .from("ai_results")
      .update(updateData)
      .eq("id", aiResult.id);

    if (updateError) {
      console.error("❌ Database update error:", updateError);
      // Don't fail the request if update fails, we still have the image
    } else {
      console.log("✅ Record updated successfully");
    }

    // 10. Return success response
    console.log("10. Returning success response...");
    const response = {
      status: "completed",
      result_url: imageUrl,
      model_used: "make-webhook",
      created_at: aiResult.created_at,
      id: aiResult.id,
    };
    console.log("✅ Success response:", response);
    console.log("=== IMAGE GENERATION API ROUTE COMPLETED SUCCESSFULLY ===");

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("❌ CRITICAL ERROR in image generation:", {
      message: error.message,
      stack: error.stack,
      name: error.name,
      cause: error.cause,
    });

    return NextResponse.json(
      {
        error: "Failed to generate image",
        details: error.message || "Unknown error occurred",
      },
      { status: 500 },
    );
  }
}
