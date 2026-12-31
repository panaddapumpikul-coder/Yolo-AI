const DEFAULT_TIMEOUT_MS = 30000;

function withTimeout(promise, ms = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

function historyToText(messages = []) {
  return messages.slice(-24).map((m) => {
    const role = m.role === "assistant" ? "Assistant" : "User";
    return role + ": " + String(m.text || "").slice(0, 12000);
  }).join("\n\n");
}

export async function callOpenAI({ apiKey, model, instructions, messages, timeoutMs }) {
  if (!apiKey) throw new Error("ยังไม่ได้ตั้งค่า OPENAI_API_KEY");
  const timer = withTimeout(null, timeoutMs);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      signal: timer.signal,
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        instructions,
        input: historyToText(messages)
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error?.message || "OpenAI API ตอบกลับไม่สำเร็จ (HTTP " + response.status + ")");
    const text = data.output_text || (data.output || [])
      .flatMap((item) => item.content || [])
      .filter((part) => part.type === "output_text")
      .map((part) => part.text)
      .join("\n");
    if (!text) throw new Error("OpenAI ไม่ส่งข้อความคำตอบกลับมา");
    return text;
  } finally {
    timer.clear();
  }
}

export async function callGemini({ apiKey, model, instructions, messages, attachments = [], timeoutMs }) {
  if (!apiKey) throw new Error("ยังไม่ได้ตั้งค่า GEMINI_API_KEY");
  const timer = withTimeout(null, timeoutMs);
  try {
    const contents = messages.slice(-24).map((m, index, arr) => {
      const parts = [{ text: String(m.text || "").slice(0, 12000) || "ช่วยตอบข้อความนี้" }];
      if (index === arr.length - 1) {
        for (const file of attachments) {
          if (file.kind === "inline" && file.data && file.mimeType) {
            parts.push({ inlineData: { mimeType: file.mimeType, data: file.data } });
          } else if (file.kind === "text" && file.content) {
            parts.push({ text: "\\n--- ไฟล์แนบ: " + String(file.name || "file") + " ---\\n" + String(file.content).slice(0, 12000) });
          }
        }
      }
      return { role: m.role === "assistant" ? "model" : "user", parts };
    });
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        signal: timer.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions }] },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 1400 }
        })
      }
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error?.message || "Gemini API ตอบกลับไม่สำเร็จ (HTTP " + response.status + ")");
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || "")
      .join("\n").trim();
    if (!text) throw new Error("Gemini ไม่ส่งข้อความคำตอบกลับมา");
    return text;
  } finally {
    timer.clear();
  }
}

export async function synthesizeWithOpenAI({ apiKey, model, instructions, openaiText, geminiText, timeoutMs }) {
  const synthesisMessages = [{
    role: "user",
    text: [
      "เปรียบเทียบคำตอบจาก AI สองตัวต่อไปนี้ แล้วสังเคราะห์เป็นคำตอบเดียว",
      "รวมประเด็นที่สอดคล้องกัน ชี้แจงข้อแตกต่าง และอย่าประดิษฐ์ข้อเท็จจริงที่ไม่มีในคำตอบ",
      "ถ้าข้อมูลไม่ตรงกัน ให้ระบุความไม่แน่ใจอย่างตรงไปตรงมา",
      "\n--- OpenAI ---\n" + openaiText,
      "\n--- Gemini ---\n" + geminiText
    ].join("\n")
  }];
  return callOpenAI({
    apiKey, model,
    instructions: instructions + "\nคุณกำลังสังเคราะห์คำตอบจากโมเดลสองตัว โปรดตอบเป็นภาษาเดียวกับคำถามและให้คำตอบที่อ่านง่าย",
    messages: synthesisMessages,
    timeoutMs
  });
}
