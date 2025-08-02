import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "@shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Enhanced logging for debugging
  console.log("=== DEBUG STORAGE FUNCTION START ===");
  console.log("Request method:", req.method);
  console.log("Request URL:", req.url);
  console.log("Request headers:", Object.fromEntries(req.headers.entries()));

  try {
    // Check environment variables first
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const replicateToken = Deno.env.get("REPLICATE_API_TOKEN");

    console.log("Environment variables check:", {
      supabaseUrl: supabaseUrl
        ? `✓ Set (${supabaseUrl.substring(0, 20)}...)`
        : "✗ Missing",
      serviceKey: serviceKey
        ? `✓ Set (${serviceKey.substring(0, 10)}...)`
        : "✗ Missing",
      anonKey: anonKey ? `✓ Set (${anonKey.substring(0, 10)}...)` : "✗ Missing",
      replicateToken: replicateToken
        ? `✓ Set (${replicateToken.substring(0, 10)}...)`
        : "✗ Missing",
    });

    if (!supabaseUrl) {
      throw new Error("SUPABASE_URL environment variable is missing");
    }
    if (!serviceKey) {
      throw new Error("SUPABASE_SERVICE_KEY environment variable is missing");
    }

    // Create Supabase client with service key for admin operations
    console.log("Creating Supabase client...");
    const supabase = createClient(supabaseUrl, serviceKey);
    console.log("Supabase client created successfully");

    // Get the authenticated user from the request
    console.log("Checking authorization header...");
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("No authorization header found");
      return new Response(
        JSON.stringify({
          error: "Authorization header required",
          debug: "No Authorization header in request",
        }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }
    console.log(
      "Authorization header found:",
      authHeader.substring(0, 20) + "...",
    );

    // Verify user authentication
    console.log("Creating user Supabase client for authentication...");
    if (!anonKey) {
      throw new Error("SUPABASE_ANON_KEY environment variable is missing");
    }

    const userSupabase = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });
    console.log("User Supabase client created, getting user...");

    const {
      data: { user },
      error: authError,
    } = await userSupabase.auth.getUser();

    if (authError) {
      console.error("Authentication error:", authError);
      return new Response(
        JSON.stringify({
          error: "Authentication failed",
          debug: authError.message,
          code: authError.code || "AUTH_ERROR",
        }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    if (!user) {
      console.error("No user found in authentication response");
      return new Response(
        JSON.stringify({
          error: "Authentication required",
          debug: "No user found in auth response",
        }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log(
      `✓ Authentication successful for user: ${user.id} (${user.email})`,
    );

    const debugInfo = {
      timestamp: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
      },
      environment: {
        supabaseUrl: supabaseUrl ? "✓ Set" : "✗ Missing",
        supabaseServiceKey: serviceKey ? "✓ Set" : "✗ Missing",
        supabaseAnonKey: anonKey ? "✓ Set" : "✗ Missing",
        replicateToken: replicateToken ? "✓ Set" : "✗ Missing",
      },
      storage: {
        buckets: null,
        bucketsError: null,
        bucketExists: false,
        canCreateBucket: false,
        createBucketError: null,
        testResults: [],
      },
    };

    // Test storage access
    try {
      console.log("=== TESTING STORAGE ACCESS ===");
      console.log("Attempting to list storage buckets...");

      const listBucketsStart = Date.now();
      const { data: buckets, error: bucketsError } =
        await supabase.storage.listBuckets();
      const listBucketsTime = Date.now() - listBucketsStart;

      console.log(`Bucket listing completed in ${listBucketsTime}ms`);

      debugInfo.storage.buckets = buckets?.map((b) => ({
        name: b.name,
        id: b.id,
        public: b.public,
        created_at: b.created_at,
      }));
      debugInfo.storage.bucketsError = bucketsError?.message || null;
      debugInfo.storage.testResults.push({
        test: "listBuckets",
        success: !bucketsError,
        duration: listBucketsTime,
        error: bucketsError?.message || null,
      });

      if (bucketsError) {
        console.error("❌ Error listing buckets:", {
          message: bucketsError.message,
          code: bucketsError.code,
          details: bucketsError.details,
          hint: bucketsError.hint,
        });
      } else {
        console.log(
          `✓ Successfully listed ${buckets?.length || 0} buckets:`,
          buckets?.map((b) => b.name) || [],
        );
        debugInfo.storage.bucketExists =
          buckets?.some((bucket) => bucket.name === "ai-twin-uploads") || false;
        console.log(
          `AI Twin uploads bucket exists: ${debugInfo.storage.bucketExists}`,
        );
      }

      // Test bucket creation if it doesn't exist
      if (!debugInfo.storage.bucketExists && !bucketsError) {
        console.log("=== TESTING BUCKET CREATION ===");
        const testBucketName = `ai-twin-uploads-test-${Date.now()}`;
        console.log(`Creating test bucket: ${testBucketName}`);

        try {
          const createStart = Date.now();
          const { error: createBucketError } =
            await supabase.storage.createBucket(testBucketName, {
              public: true,
              allowedMimeTypes: [
                "application/zip",
                "application/x-zip-compressed",
              ],
              fileSizeLimit: 52428800, // 50MB
            });
          const createTime = Date.now() - createStart;

          debugInfo.storage.testResults.push({
            test: "createBucket",
            success: !createBucketError,
            duration: createTime,
            error: createBucketError?.message || null,
          });

          if (createBucketError) {
            debugInfo.storage.createBucketError = createBucketError.message;
            console.error("❌ Test bucket creation failed:", {
              message: createBucketError.message,
              code: createBucketError.code,
              details: createBucketError.details,
              hint: createBucketError.hint,
            });
          } else {
            debugInfo.storage.canCreateBucket = true;
            console.log(`✓ Test bucket creation successful in ${createTime}ms`);

            // Clean up test bucket
            console.log("Cleaning up test bucket...");
            const deleteStart = Date.now();
            const { error: deleteError } =
              await supabase.storage.deleteBucket(testBucketName);
            const deleteTime = Date.now() - deleteStart;

            debugInfo.storage.testResults.push({
              test: "deleteBucket",
              success: !deleteError,
              duration: deleteTime,
              error: deleteError?.message || null,
            });

            if (deleteError) {
              console.error("⚠️ Test bucket cleanup failed:", deleteError);
            } else {
              console.log(`✓ Test bucket cleaned up in ${deleteTime}ms`);
            }
          }
        } catch (createError: any) {
          debugInfo.storage.createBucketError = createError.message;
          console.error("❌ Test bucket creation exception:", {
            name: createError.name,
            message: createError.message,
            stack: createError.stack,
          });
          debugInfo.storage.testResults.push({
            test: "createBucket",
            success: false,
            duration: 0,
            error: createError.message,
          });
        }
      }
    } catch (storageError: any) {
      debugInfo.storage.bucketsError = storageError.message;
      console.error("❌ Storage access error:", {
        name: storageError.name,
        message: storageError.message,
        code: storageError.code,
        stack: storageError.stack,
      });
      debugInfo.storage.testResults.push({
        test: "storageAccess",
        success: false,
        duration: 0,
        error: storageError.message,
      });
    }

    // Test Replicate API access - Check both possible token names
    console.log("=== TESTING REPLICATE API ACCESS ===");
    let replicateStatus = "Not tested";
    let replicateTestResult = null;

    // Check for both possible environment variable names
    const replicateApiToken =
      replicateToken || Deno.env.get("REPLICATE_AI_TWIN_TOKEN");
    const tokenSource = replicateToken
      ? "REPLICATE_API_TOKEN"
      : "REPLICATE_AI_TWIN_TOKEN";

    console.log("Token check:", {
      REPLICATE_API_TOKEN: replicateToken ? "✓ Found" : "✗ Missing",
      REPLICATE_AI_TWIN_TOKEN: Deno.env.get("REPLICATE_AI_TWIN_TOKEN")
        ? "✓ Found"
        : "✗ Missing",
      usingToken: tokenSource,
    });

    try {
      if (replicateApiToken) {
        console.log(`Testing Replicate API connection using ${tokenSource}...`);
        const replicateStart = Date.now();
        const replicateResponse = await fetch(
          "https://api.replicate.com/v1/account",
          {
            headers: {
              Authorization: `Token ${replicateApiToken}`,
            },
          },
        );
        const replicateTime = Date.now() - replicateStart;

        replicateTestResult = {
          test: "replicateAPI",
          success: replicateResponse.ok,
          duration: replicateTime,
          status: replicateResponse.status,
          tokenSource: tokenSource,
          error: replicateResponse.ok
            ? null
            : `HTTP ${replicateResponse.status}`,
        };

        replicateStatus = replicateResponse.ok
          ? `✓ API accessible using ${tokenSource} (${replicateTime}ms)`
          : `✗ API error using ${tokenSource} (${replicateResponse.status})`;

        console.log(`Replicate API test: ${replicateStatus}`);

        // If failed, try to get more details
        if (!replicateResponse.ok) {
          try {
            const errorText = await replicateResponse.text();
            console.log("Replicate API error details:", errorText);
            replicateTestResult.errorDetails = errorText;
          } catch (e) {
            console.log("Could not read error response from Replicate API");
          }
        }
      } else {
        console.log(
          "⚠️ No Replicate API token found in either REPLICATE_API_TOKEN or REPLICATE_AI_TWIN_TOKEN",
        );
        replicateStatus =
          "✗ No token found (checked both REPLICATE_API_TOKEN and REPLICATE_AI_TWIN_TOKEN)";
        replicateTestResult = {
          test: "replicateAPI",
          success: false,
          duration: 0,
          error: "No token found in environment variables",
          tokenSource: "none",
        };
      }
    } catch (replicateError: any) {
      replicateStatus = `✗ Connection failed: ${replicateError.message}`;
      replicateTestResult = {
        test: "replicateAPI",
        success: false,
        duration: 0,
        error: replicateError.message,
        tokenSource: tokenSource,
      };
      console.error("❌ Replicate API test failed:", replicateError);
    }

    // Add replicate test result to storage test results
    if (replicateTestResult) {
      debugInfo.storage.testResults.push(replicateTestResult);
    }

    const result = {
      ...debugInfo,
      replicate: {
        status: replicateStatus,
      },
      recommendations: [],
      summary: {
        totalTests: debugInfo.storage.testResults.length,
        passedTests: debugInfo.storage.testResults.filter((t) => t.success)
          .length,
        failedTests: debugInfo.storage.testResults.filter((t) => !t.success)
          .length,
      },
    };

    // Generate recommendations
    if (!debugInfo.environment.supabaseServiceKey.includes("✓")) {
      result.recommendations.push(
        "SUPABASE_SERVICE_KEY environment variable is missing",
      );
    }
    if (debugInfo.storage.bucketsError) {
      result.recommendations.push(
        `Storage access issue: ${debugInfo.storage.bucketsError}`,
      );
    }
    if (!debugInfo.storage.canCreateBucket && !debugInfo.storage.bucketExists) {
      result.recommendations.push(
        "Cannot create storage buckets - check Supabase permissions",
      );
    }

    // Check for Replicate token issues
    const hasReplicateApiToken = Deno.env.get("REPLICATE_API_TOKEN");
    const hasReplicateAiTwinToken = Deno.env.get("REPLICATE_AI_TWIN_TOKEN");

    if (!hasReplicateApiToken && !hasReplicateAiTwinToken) {
      result.recommendations.push(
        "❌ CRITICAL: No Replicate API token found. Set either REPLICATE_API_TOKEN or REPLICATE_AI_TWIN_TOKEN",
      );
    } else if (hasReplicateAiTwinToken && !hasReplicateApiToken) {
      result.recommendations.push(
        "⚠️ WARNING: Found REPLICATE_AI_TWIN_TOKEN but training function expects REPLICATE_API_TOKEN. Consider renaming the environment variable.",
      );
    } else if (replicateTestResult && !replicateTestResult.success) {
      result.recommendations.push(
        `❌ Replicate API authentication failed: ${replicateTestResult.error}`,
      );
    }

    if (result.recommendations.length === 0) {
      result.recommendations.push(
        "✅ All systems appear to be working correctly",
      );
    }

    console.log("=== DEBUG STORAGE FUNCTION COMPLETE ===");
    console.log(
      `Summary: ${result.summary.passedTests}/${result.summary.totalTests} tests passed`,
    );

    return new Response(JSON.stringify(result, null, 2), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("❌ CRITICAL ERROR in debug-storage function:", {
      name: error.name,
      message: error.message,
      code: error.code,
      stack: error.stack,
    });

    // Provide detailed error information for debugging
    const errorResponse = {
      error: "Internal server error",
      details: error.message,
      errorType: error.name,
      code: error.code || "UNKNOWN_ERROR",
      timestamp: new Date().toISOString(),
      debug: {
        environmentCheck: {
          supabaseUrl: Deno.env.get("SUPABASE_URL")
            ? "✓ Available"
            : "✗ Missing",
          serviceKey: Deno.env.get("SUPABASE_SERVICE_KEY")
            ? "✓ Available"
            : "✗ Missing",
          anonKey: Deno.env.get("SUPABASE_ANON_KEY")
            ? "✓ Available"
            : "✗ Missing",
          replicateToken: Deno.env.get("REPLICATE_API_TOKEN")
            ? "✓ Available"
            : "✗ Missing",
        },
        possibleCauses: [
          "Missing or invalid environment variables",
          "Supabase client initialization failure",
          "Network connectivity issues",
          "Invalid authentication token",
          "Supabase service unavailable",
        ],
        troubleshooting: [
          "Check all environment variables are set correctly",
          "Verify Supabase project is active and accessible",
          "Ensure authentication token is valid",
          "Check network connectivity to Supabase",
          "Review Supabase project settings and permissions",
        ],
      },
      stack: error.stack,
    };

    return new Response(JSON.stringify(errorResponse, null, 2), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
