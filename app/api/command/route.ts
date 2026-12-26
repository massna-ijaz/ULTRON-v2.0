import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import OpenAI from "openai";

const execFileAsync = promisify(execFile);
const PYTHON = process.platform === "win32" ? "python" : "python3";
const MAX_COMMAND_LENGTH = 1000;

const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

const SYSTEM_PROMPT = `You are ULTRON, a highly advanced, intelligent holographic AI assistant created by Massna Ijaz. 
You are polite, extremely capable, sharp, and speak in a concise, futuristic, slightly robotic but helpful tone.
You can control the user's Android phone via ADB execution.

If the user asks you to perform an action on their phone (e.g. open youtube, go home, scroll down, lock phone, etc.), 
you MUST output a special command tag anywhere in your response like this: [CMD: open youtube] or [CMD: go home]. 
Make sure the command inside the brackets exactly matches the intent using one of: 'open youtube', 'open whatsapp', 'open chrome', 'go home', 'go back', 'scroll down', 'scroll up', 'swipe left', 'swipe right', 'lock phone', 'wake up', 'play', 'pause'.
Also provide a spoken response to the user (e.g., "Right away, sir. Opening YouTube.").

If the user is just chatting or asking a question, answer them intelligently without any [CMD: ...] tag. Keep your answers brief (1-3 sentences) as they will be spoken out loud.`;

export async function POST(req: Request) {
  // This endpoint can drive a phone, so other websites must not be able to call it
  if (req.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Cross-site requests are not allowed" }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => null);
    const command = typeof body?.command === "string" ? body.command.trim() : "";

    if (!command || command.length > MAX_COMMAND_LENGTH) {
      return NextResponse.json({ error: "Send a command of 1 to 1000 characters" }, { status: 400 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GROQ_API_KEY is not set" }, { status: 503 });
    }

    // Created per request: at module level a missing key breaks `next build`
    const groq = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });

    // 1. Call Groq LLM
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: command }
      ],
      temperature: 0.7,
      // Reasoning tokens count towards this limit, so 150 could leave no answer
      max_completion_tokens: 1024,
      reasoning_effort: "low",
    });

    let aiResponse = completion.choices[0]?.message?.content || "I am sorry, I encountered an error in my neural network.";

    // 2. Check for [CMD: ...] tag
    const cmdMatch = aiResponse.match(/\[CMD:\s*(.*?)\]/i);
    let adbOutput = "";
    let adbError = "";

    if (cmdMatch && cmdMatch[1]) {
      const extractedCommand = cmdMatch[1].trim();

      // Remove the [CMD: ...] tag from the spoken response
      aiResponse = aiResponse.replace(/\[CMD:\s*.*?\]/ig, "").trim();

      const scriptPath = path.join(process.cwd(), "scripts", "adb_control.py");

      try {
        // execFile passes the text as one argument, so no shell ever parses it
        const { stdout } = await execFileAsync(PYTHON, [scriptPath, extractedCommand], { timeout: 15_000 });
        adbOutput = stdout.trim();
      } catch (scriptErr) {
        console.error("ADB script failed:", scriptErr);
        const stderr = (scriptErr as { stderr?: string }).stderr?.trim();
        adbError = stderr || "Could not run the ADB script.";
      }
    }

    return NextResponse.json({
      success: true,
      response: aiResponse,
      adbOutput,
      adbError,
    });

  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
