import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "@shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  console.log("=== TROUBLESHOOT CONNECTIONS FUNCTION START ===");
  console.log("Request method:", req.method);
  console.log("Request URL:", req.url);

  try {
    // Check environment variables first
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const picaSecretKey = Deno.env.get("PICA_SECRET_KEY");
    const picaConnectionKey = Deno.env.get("PICA_MAKE_CONNECTION_KEY");

    console.log("Environment variables check:", {
      supabaseUrl: supabaseUrl
        ? `✓ Set (${supabaseUrl.substring(0, 20)}...)`
        : "✗ Missing",
      anonKey: anonKey ? `✓ Set (${anonKey.substring(0, 10)}...)` : "✗ Missing",
      picaSecretKey: picaSecretKey
        ? `✓ Set (${picaSecretKey.substring(0, 10)}...)`
        : "✗ Missing",
      picaConnectionKey: picaConnectionKey
        ? `✓ Set (${picaConnectionKey.substring(0, 20)}...)`
        : "✗ Missing",
    });

    if (!supabaseUrl || !anonKey) {
      throw new Error("Missing required Supabase environment variables");
    }

    // Verify user authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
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

    const userSupabase = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const {
      data: { user },
      error: authError,
    } = await userSupabase.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({
          error: "Authentication failed",
          debug: authError?.message || "No user found",
        }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log(`✓ Authentication successful for user: ${user.id}`);

    const troubleshootInfo = {
      timestamp: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
      },
      environment: {
        supabaseUrl: supabaseUrl ? "✓ Set" : "✗ Missing",
        supabaseAnonKey: anonKey ? "✓ Set" : "✗ Missing",
        picaSecretKey: picaSecretKey ? "✓ Set" : "✗ Missing",
        picaConnectionKey: picaConnectionKey ? "✓ Set" : "✗ Missing",
        replicateApiToken: Deno.env.get("REPLICATE_API_TOKEN")
          ? "✓ Set"
          : "✗ Missing",
        replicateAiTwinToken: Deno.env.get("REPLICATE_AI_TWIN_TOKEN")
          ? "✓ Set"
          : "✗ Missing",
      },
      connections: null,
      connectionsError: null,
      testResults: [],
    };

    // Test Supabase Storage with Service Key
    console.log("=== TESTING SUPABASE STORAGE ACCESS ===");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_KEY");

    if (!serviceKey) {
      console.error(
        "❌ SUPABASE_SERVICE_KEY not found - cannot test storage admin operations",
      );
      troubleshootInfo.testResults.push({
        test: "storageAccess",
        success: false,
        duration: 0,
        error: "SUPABASE_SERVICE_KEY environment variable missing",
      });
    } else {
      try {
        console.log("Creating admin Supabase client with service key...");
        const adminSupabase = createClient(supabaseUrl, serviceKey);

        // Test storage bucket listing
        console.log("Testing storage bucket access...");
        const storageStart = Date.now();
        const { data: buckets, error: bucketsError } =
          await adminSupabase.storage.listBuckets();
        const storageTime = Date.now() - storageStart;

        console.log(`Storage bucket listing completed in ${storageTime}ms`);
        console.log("Available buckets:", buckets?.map((b) => b.name) || []);

        const aiTwinBucketExists =
          buckets?.some((bucket) => bucket.name === "ai-twin-uploads") || false;
        console.log(`AI Twin uploads bucket exists: ${aiTwinBucketExists}`);

        troubleshootInfo.testResults.push({
          test: "storageAccess",
          success: !bucketsError,
          duration: storageTime,
          error: bucketsError?.message || null,
          bucketCount: buckets?.length || 0,
          aiTwinBucketExists: aiTwinBucketExists,
          availableBuckets: buckets?.map((b) => b.name) || [],
        });

        // Test bucket creation if AI Twin bucket doesn't exist
        if (!aiTwinBucketExists && !bucketsError) {
          console.log("=== TESTING AI TWIN BUCKET CREATION ===");
          try {
            const createStart = Date.now();
            const { error: createError } =
              await adminSupabase.storage.createBucket("ai-twin-uploads", {
                public: true,
                allowedMimeTypes: [
                  "application/zip",
                  "application/x-zip-compressed",
                ],
                fileSizeLimit: 52428800, // 50MB
              });
            const createTime = Date.now() - createStart;

            troubleshootInfo.testResults.push({
              test: "createAiTwinBucket",
              success: !createError,
              duration: createTime,
              error: createError?.message || null,
              bucketName: "ai-twin-uploads",
            });

            if (createError) {
              console.error("❌ Failed to create ai-twin-uploads bucket:", {
                message: createError.message,
                code: createError.code,
                details: createError.details,
                hint: createError.hint,
              });
            } else {
              console.log(
                `✓ Successfully created ai-twin-uploads bucket in ${createTime}ms`,
              );
            }
          } catch (createBucketError: any) {
            console.error(
              "❌ Exception during bucket creation:",
              createBucketError,
            );
            troubleshootInfo.testResults.push({
              test: "createAiTwinBucket",
              success: false,
              duration: 0,
              error: createBucketError.message,
              bucketName: "ai-twin-uploads",
            });
          }
        }

        if (bucketsError) {
          console.error("❌ Storage bucket access failed:", {
            message: bucketsError.message,
            code: bucketsError.code,
            details: bucketsError.details,
            hint: bucketsError.hint,
          });
        } else {
          console.log(`✓ Storage access successful in ${storageTime}ms`);
        }
      } catch (storageError: any) {
        console.error("❌ Storage connectivity test failed:", storageError);
        troubleshootInfo.testResults.push({
          test: "storageAccess",
          success: false,
          duration: 0,
          error: storageError.message,
          errorType: storageError.name,
        });
      }
    }

    // Test basic Supabase database connectivity
    console.log("=== TESTING SUPABASE DATABASE CONNECTIVITY ===");
    try {
      const supabaseStart = Date.now();
      const { data: testData, error: testError } = await userSupabase
        .from("users")
        .select("user_id")
        .eq("user_id", user.id)
        .limit(1);
      const supabaseTime = Date.now() - supabaseStart;

      troubleshootInfo.testResults.push({
        test: "supabaseQuery",
        success: !testError,
        duration: supabaseTime,
        error: testError?.message || null,
        recordsFound: testData?.length || 0,
      });

      if (testError) {
        console.error("❌ Supabase query failed:", testError);
      } else {
        console.log(`✓ Supabase query successful in ${supabaseTime}ms`);
      }
    } catch (supabaseError: any) {
      console.error("❌ Supabase connectivity test failed:", supabaseError);
      troubleshootInfo.testResults.push({
        test: "supabaseQuery",
        success: false,
        duration: 0,
        error: supabaseError.message,
      });
    }

    // Test Replicate API connectivity
    console.log("=== TESTING REPLICATE API CONNECTIVITY ===");
    const replicateToken =
      Deno.env.get("REPLICATE_API_TOKEN") ||
      Deno.env.get("REPLICATE_AI_TWIN_TOKEN");
    const tokenSource = Deno.env.get("REPLICATE_API_TOKEN")
      ? "REPLICATE_API_TOKEN"
      : "REPLICATE_AI_TWIN_TOKEN";

    if (replicateToken) {
      try {
        console.log(`Testing Replicate API with ${tokenSource}...`);
        const replicateStart = Date.now();
        const replicateResponse = await fetch(
          "https://api.replicate.com/v1/account",
          {
            headers: {
              Authorization: `Token ${replicateToken}`,
            },
          },
        );
        const replicateTime = Date.now() - replicateStart;

        troubleshootInfo.testResults.push({
          test: "replicateAPI",
          success: replicateResponse.ok,
          duration: replicateTime,
          status: replicateResponse.status,
          tokenSource: tokenSource,
          error: replicateResponse.ok
            ? null
            : `HTTP ${replicateResponse.status}`,
        });

        if (replicateResponse.ok) {
          console.log(
            `✓ Replicate API accessible using ${tokenSource} (${replicateTime}ms)`,
          );
        } else {
          const errorText = await replicateResponse.text();
          console.error(
            `❌ Replicate API error using ${tokenSource}:`,
            errorText,
          );
        }
      } catch (replicateError: any) {
        console.error("❌ Replicate API test failed:", replicateError);
        troubleshootInfo.testResults.push({
          test: "replicateAPI",
          success: false,
          duration: 0,
          error: replicateError.message,
          tokenSource: tokenSource,
        });
      }
    } else {
      console.log("⚠️ No Replicate API token found");
      troubleshootInfo.testResults.push({
        test: "replicateAPI",
        success: false,
        duration: 0,
        error: "No Replicate API token found",
        tokenSource: "none",
      });
    }

    // Test PICA connections if environment variables are available
    if (picaSecretKey && picaConnectionKey) {
      console.log("=== TESTING PICA CONNECTIONS ===");
      console.log("PICA credentials check:", {
        secretKeyLength: picaSecretKey.length,
        connectionKeyLength: picaConnectionKey.length,
        secretKeyPrefix: picaSecretKey.substring(0, 8) + "...",
        connectionKeyPrefix: picaConnectionKey.substring(0, 20) + "...",
      });

      try {
        const connectionsUrl =
          "https://api.picaos.com/v1/passthrough/api/v2/connections";
        const params = new URLSearchParams({ teamId: "22" });
        const fullUrl = `${connectionsUrl}?${params}`;

        console.log("Calling PICA connections API:", fullUrl);
        console.log("Request headers being sent:", {
          "Content-Type": "application/json",
          "x-pica-secret": `${picaSecretKey.substring(0, 8)}...`,
          "x-pica-connection-key": `${picaConnectionKey.substring(0, 20)}...`,
          "x-pica-action-id":
            "conn_mod_def::GDAH_Q8TVuI::ta_g54h6SiC7rthglbyVqA",
        });

        const connectionsStart = Date.now();
        const connectionsResponse = await fetch(fullUrl, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "x-pica-secret": picaSecretKey,
            "x-pica-connection-key": picaConnectionKey,
            "x-pica-action-id":
              "conn_mod_def::GDAH_Q8TVuI::ta_g54h6SiC7rthglbyVqA",
          },
        });
        const connectionsTime = Date.now() - connectionsStart;

        console.log(
          "PICA connections response status:",
          connectionsResponse.status,
        );
        console.log(
          "PICA connections response headers:",
          Object.fromEntries(connectionsResponse.headers.entries()),
        );

        let errorDetails = null;
        let errorText = null;

        if (!connectionsResponse.ok) {
          try {
            errorText = await connectionsResponse.text();
            console.error("PICA connections error response:", errorText);

            // Try to parse as JSON for more details
            try {
              const errorJson = JSON.parse(errorText);
              errorDetails = errorJson;
              console.error("PICA error details (JSON):", errorJson);
            } catch (parseError) {
              console.log("PICA error response is not JSON, treating as text");
            }
          } catch (readError) {
            console.error("Failed to read PICA error response:", readError);
            errorText = "Failed to read error response";
          }
        }

        troubleshootInfo.testResults.push({
          test: "picaConnections",
          success: connectionsResponse.ok,
          duration: connectionsTime,
          status: connectionsResponse.status,
          error: connectionsResponse.ok
            ? null
            : `HTTP ${connectionsResponse.status}`,
          errorDetails: errorDetails,
          errorText: errorText,
          credentials: {
            secretKeyValid: picaSecretKey && picaSecretKey.length > 10,
            connectionKeyValid:
              picaConnectionKey && picaConnectionKey.length > 20,
            secretKeyFormat: picaSecretKey ? "Present" : "Missing",
            connectionKeyFormat: picaConnectionKey ? "Present" : "Missing",
          },
        });

        if (connectionsResponse.ok) {
          const connectionsData = await connectionsResponse.json();
          console.log(
            "PICA connections data:",
            JSON.stringify(connectionsData, null, 2),
          );
          troubleshootInfo.connections = connectionsData.connections || [];
          console.log(
            `✓ Successfully retrieved ${troubleshootInfo.connections.length} connections`,
          );
        } else {
          troubleshootInfo.connectionsError =
            errorText || `HTTP ${connectionsResponse.status}`;

          // Provide specific guidance based on status code
          if (connectionsResponse.status === 403) {
            console.error("❌ PICA 403 Forbidden - Possible causes:");
            console.error("  • Invalid or expired PICA_SECRET_KEY");
            console.error("  • Invalid or expired PICA_MAKE_CONNECTION_KEY");
            console.error("  • Incorrect team ID (currently using: 22)");
            console.error("  • PICA account permissions insufficient");
            console.error("  • API endpoint access revoked");
          } else if (connectionsResponse.status === 401) {
            console.error("❌ PICA 401 Unauthorized - Authentication failed");
          } else if (connectionsResponse.status === 429) {
            console.error("❌ PICA 429 Rate Limited - Too many requests");
          }
        }
      } catch (connectionsError: any) {
        console.error("PICA connections test failed:", connectionsError);
        troubleshootInfo.connectionsError = connectionsError.message;
        troubleshootInfo.testResults.push({
          test: "picaConnections",
          success: false,
          duration: 0,
          error: connectionsError.message,
          errorType: connectionsError.name,
          credentials: {
            secretKeyValid: picaSecretKey && picaSecretKey.length > 10,
            connectionKeyValid:
              picaConnectionKey && picaConnectionKey.length > 20,
            secretKeyFormat: picaSecretKey ? "Present" : "Missing",
            connectionKeyFormat: picaConnectionKey ? "Present" : "Missing",
          },
        });
      }
    } else {
      console.log(
        "⚠️ PICA environment variables not available, skipping connections test",
      );
      troubleshootInfo.testResults.push({
        test: "picaConnections",
        success: false,
        duration: 0,
        error: "PICA environment variables not available",
        missingVars: {
          picaSecretKey: !picaSecretKey,
          picaConnectionKey: !picaConnectionKey,
        },
      });
    }

    const result = {
      ...troubleshootInfo,
      summary: {
        totalTests: troubleshootInfo.testResults.length,
        passedTests: troubleshootInfo.testResults.filter((t) => t.success)
          .length,
        failedTests: troubleshootInfo.testResults.filter((t) => !t.success)
          .length,
      },
      recommendations: [],
    };

    // Generate detailed recommendations based on test results
    const failedTests = troubleshootInfo.testResults.filter((t) => !t.success);

    if (failedTests.length > 0) {
      result.recommendations.push(`❌ ${failedTests.length} test(s) failed:`);

      failedTests.forEach((test) => {
        if (test.test === "picaConnections") {
          if (test.status === 403) {
            result.recommendations.push(
              `  • PICA Connection (HTTP 403): Authentication failed`,
            );
            result.recommendations.push(
              `    → Check PICA_SECRET_KEY is valid and not expired`,
            );
            result.recommendations.push(
              `    → Verify PICA_MAKE_CONNECTION_KEY has correct permissions`,
            );
            result.recommendations.push(
              `    → Confirm team ID '22' is correct for your account`,
            );
            result.recommendations.push(
              `    → Contact PICA support if credentials appear correct`,
            );
          } else {
            result.recommendations.push(`  • ${test.test}: ${test.error}`);
          }
        } else if (test.test === "storageAccess") {
          result.recommendations.push(`  • Storage Access: ${test.error}`);
          result.recommendations.push(
            `    → Verify SUPABASE_SERVICE_KEY has storage admin permissions`,
          );
          result.recommendations.push(
            `    → Check Supabase project storage quota and settings`,
          );
        } else if (test.test === "createAiTwinBucket") {
          result.recommendations.push(
            `  • AI Twin Bucket Creation: ${test.error}`,
          );
          result.recommendations.push(
            `    → Ensure service key has storage.buckets.create permission`,
          );
          result.recommendations.push(
            `    → Check if storage quota allows new buckets`,
          );
        } else {
          result.recommendations.push(`  • ${test.test}: ${test.error}`);
        }
      });
    }

    // Check for missing environment variables
    if (!picaSecretKey || !picaConnectionKey) {
      result.recommendations.push(
        "⚠️ PICA environment variables missing - some troubleshooting features unavailable",
      );
      if (!picaSecretKey) {
        result.recommendations.push(
          "    → Set PICA_SECRET_KEY environment variable",
        );
      }
      if (!picaConnectionKey) {
        result.recommendations.push(
          "    → Set PICA_MAKE_CONNECTION_KEY environment variable",
        );
      }
    }

    if (!replicateToken) {
      result.recommendations.push(
        "❌ No Replicate API token found - AI training will not work",
      );
      result.recommendations.push(
        "    → Set REPLICATE_API_TOKEN or REPLICATE_AI_TWIN_TOKEN environment variable",
      );
    }

    // Check for service key issues
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_KEY");
    if (!serviceKey) {
      result.recommendations.push(
        "❌ SUPABASE_SERVICE_KEY missing - required for storage operations",
      );
      result.recommendations.push(
        "    → Add SUPABASE_SERVICE_KEY to environment variables",
      );
      result.recommendations.push(
        "    → Ensure service key has storage admin permissions",
      );
    }

    // Check storage bucket status
    const storageTest = troubleshootInfo.testResults.find(
      (t) => t.test === "storageAccess",
    );
    if (storageTest && storageTest.success && !storageTest.aiTwinBucketExists) {
      const bucketCreateTest = troubleshootInfo.testResults.find(
        (t) => t.test === "createAiTwinBucket",
      );
      if (!bucketCreateTest || !bucketCreateTest.success) {
        result.recommendations.push(
          "⚠️ AI Twin bucket missing and could not be created automatically",
        );
        result.recommendations.push(
          "    → Manually create 'ai-twin-uploads' bucket in Supabase dashboard",
        );
        result.recommendations.push(
          "    → Set bucket to public with ZIP file mime types allowed",
        );
      }
    }

    if (result.recommendations.length === 0) {
      result.recommendations.push("✅ All connectivity tests passed");
    }

    console.log("=== TROUBLESHOOT CONNECTIONS FUNCTION COMPLETE ===");
    console.log(
      `Summary: ${result.summary.passedTests}/${result.summary.totalTests} tests passed`,
    );

    return new Response(JSON.stringify(result, null, 2), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("❌ CRITICAL ERROR in troubleshoot-connections function:", {
      name: error.name,
      message: error.message,
      code: error.code,
      stack: error.stack,
    });

    const errorResponse = {
      error: "Internal server error in troubleshoot function",
      details: error.message,
      errorType: error.name,
      code: error.code || "UNKNOWN_ERROR",
      timestamp: new Date().toISOString(),
      stack: error.stack,
    };

    return new Response(JSON.stringify(errorResponse, null, 2), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
