import type { ParsedAiFile } from "@/lib/ai-file-parser";

export type FieldConfidence = "confirmed" | "review" | "missing";

export type ExtractedField<T = string | null> = {
  value: T;
  status: FieldConfidence;
  source?: string;
};

export type ExtractedOrderPayload = {
  // Product
  titleAr: ExtractedField<string | null>;
  titleEn: ExtractedField<string | null>;
  productType: ExtractedField<string | null>;
  productCategory: ExtractedField<string | null>;
  descriptionAr: ExtractedField<string | null>;
  descriptionEn: ExtractedField<string | null>;
  fabricType: ExtractedField<string | null>;
  fabricComposition: ExtractedField<string | null>;
  fabricWeightGsm: ExtractedField<string | null>;
  productColors: ExtractedField<string | null>;
  availableSizes: ExtractedField<string | null>;
  sizeDistribution: ExtractedField<string | null>;
  targetQuantity: ExtractedField<string | null>;
  minimumQuantity: ExtractedField<string | null>;
  manufacturingSpecs: ExtractedField<string | null>;
  requiredAccessories: ExtractedField<string | null>;

  // Financial
  unitManufacturingCost: ExtractedField<string | null>;
  unitPrice: ExtractedField<string | null>;
  estimatedExpenses: ExtractedField<string | null>;
  participationValue: ExtractedField<string | null>;
  executionDays: ExtractedField<string | null>;

  // Execution
  factoryName: ExtractedField<string | null>;
  city: ExtractedField<string | null>;
  suppliers: ExtractedField<string | null>;
  customerName: ExtractedField<string | null>;
  customerContact: ExtractedField<string | null>;
  materialsStatus: ExtractedField<string | null>;
  startDate: ExtractedField<string | null>;
  expectedEndDate: ExtractedField<string | null>;
  finalDeliveryDate: ExtractedField<string | null>;
  stagesText: ExtractedField<string | null>;
  qualityRequirements: ExtractedField<string | null>;
  additionalNotes: ExtractedField<string | null>;
};

export type AiEngineMode = "gemini" | "openai" | "local_structured";

export type AiExtractionResult = {
  engineMode: AiEngineMode;
  payload: ExtractedOrderPayload;
  warnings: string[];
  intakeStatus: "NEEDS_REVIEW" | "INCOMPLETE";
};

function missingField(source?: string): ExtractedField<string | null> {
  return { value: null, status: "missing", source };
}

export function createEmptyExtractedPayload(): ExtractedOrderPayload {
  return {
    titleAr: missingField(),
    titleEn: missingField(),
    productType: missingField(),
    productCategory: missingField(),
    descriptionAr: missingField(),
    descriptionEn: missingField(),
    fabricType: missingField(),
    fabricComposition: missingField(),
    fabricWeightGsm: missingField(),
    productColors: missingField(),
    availableSizes: missingField(),
    sizeDistribution: missingField(),
    targetQuantity: missingField(),
    minimumQuantity: missingField(),
    manufacturingSpecs: missingField(),
    requiredAccessories: missingField(),
    unitManufacturingCost: missingField(),
    unitPrice: missingField(),
    estimatedExpenses: missingField(),
    participationValue: missingField(),
    executionDays: missingField(),
    factoryName: missingField(),
    city: missingField(),
    suppliers: missingField(),
    customerName: missingField(),
    customerContact: missingField(),
    materialsStatus: missingField(),
    startDate: missingField(),
    expectedEndDate: missingField(),
    finalDeliveryDate: missingField(),
    stagesText: missingField(),
    qualityRequirements: missingField(),
    additionalNotes: missingField(),
  };
}

const REQUIRED_KEYS: (keyof ExtractedOrderPayload)[] = [
  "titleAr",
  "targetQuantity",
  "unitPrice",
  "factoryName",
  "city",
];

export function evaluateIntakeStatus(
  payload: ExtractedOrderPayload,
): "NEEDS_REVIEW" | "INCOMPLETE" {
  const hasMissingRequired = REQUIRED_KEYS.some(
    (k) => !payload[k].value || payload[k].value.trim().length === 0,
  );
  return hasMissingRequired ? "INCOMPLETE" : "NEEDS_REVIEW";
}

function normalizeDigits(text: string): string {
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  return text.replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)));
}

function cleanNumberString(raw: string): string | null {
  const normalized = normalizeDigits(raw).replace(/,/g, "").trim();
  const m = /\d+(?:\.\d{1,2})?/.exec(normalized);
  return m ? m[0] : null;
}

function cleanIntString(raw: string): string | null {
  const normalized = normalizeDigits(raw).replace(/,/g, "").trim();
  const m = /\d+/.exec(normalized);
  return m ? m[0] : null;
}

function matchLineValue(
  text: string,
  patterns: RegExp[],
): { value: string; confidence: FieldConfidence } | null {
  for (const pat of patterns) {
    const m = pat.exec(text);
    const val = m?.[1]?.trim();
    if (val && val.length > 0) {
      return { value: val.slice(0, 500), confidence: "confirmed" };
    }
  }
  return null;
}

function extractLocally(
  files: ParsedAiFile[],
  promptNote: string,
): AiExtractionResult {
  const payload = createEmptyExtractedPayload();
  const warnings: string[] = [];

  const combinedParts: string[] = [];
  if (promptNote.trim()) {
    combinedParts.push(promptNote.trim());
  }
  let hasImageOrScannedPdf = false;
  for (const f of files) {
    if (f.extractedText.trim()) {
      combinedParts.push(f.extractedText.trim());
    }
    if (f.isScannedOrImage) {
      hasImageOrScannedPdf = true;
    }
  }
  const text = combinedParts.join("\n");

  const assign = (
    key: keyof ExtractedOrderPayload,
    patterns: RegExp[],
    transform?: (raw: string) => string | null,
    src = "local-parser",
  ) => {
    const hit = matchLineValue(text, patterns);
    if (!hit) return;
    const finalVal = transform ? transform(hit.value) : hit.value;
    if (finalVal && finalVal.trim()) {
      payload[key] = {
        value: finalVal.trim(),
        status: transform ? "review" : hit.confidence,
        source: src,
      };
    }
  };

  assign("titleAr", [
    /(?:اسم المنتج|المنتج|الموديل|العنوان|Product Name)\s*[:|\-–]\s*([^\n|]{2,140})/i,
  ]);
  assign("titleEn", [
    /(?:English Name|Title En|Product Name \(EN\)|الاسم بالإنجليزية)\s*[:|\-–]\s*([A-Za-z0-9\s\-_/&()]{2,140})/i,
  ]);
  assign("productType", [
    /(?:نوع المنتج|النوع|نوع الملابس|Product Type)\s*[:|\-–]\s*([^\n|]{2,100})/i,
  ]);
  assign("productCategory", [
    /(?:التصنيف|الفئة|Category|Product Category)\s*[:|\-–]\s*([^\n|]{2,100})/i,
  ]);
  assign("descriptionAr", [
    /(?:وصف المنتج|الوصف|التفاصيل|Description)\s*[:|\-–]\s*([^\n]{5,600})/i,
  ]);
  assign("fabricType", [
    /(?:نوع القماش|القماش|الخامة|الخامات|Fabric(?: Type)?)\s*[:|\-–]\s*([^\n|]{2,120})/i,
  ]);
  assign("fabricComposition", [
    /(?:تركيب القماش|التركيب|نسبة القطن|Composition|Fabric Composition)\s*[:|\-–]\s*([^\n|]{2,160})/i,
  ]);
  assign(
    "fabricWeightGsm",
    [/(?:وزن القماش|الوزن|GSM|Weight)\s*[:|\-–]?\s*(\d{2,4})\s*(?:gsm|جرام)?/i],
    cleanIntString,
  );
  assign("productColors", [
    /(?:الألوان|اللون|Colors?|Color)\s*[:|\-–]\s*([^\n|]{2,180})/i,
  ]);
  assign("availableSizes", [
    /(?:المقاسات المتاحة|المقاسات|Sizes?)\s*[:|\-–]\s*([^\n|]{1,180})/i,
  ]);
  assign("sizeDistribution", [
    /(?:توزيع المقاسات|Size Distribution)\s*[:|\-–]\s*([^\n|]{2,250})/i,
  ]);
  assign(
    "targetQuantity",
    [
      /(?:عدد القطع|الكمية المستهدفة|الكمية المطلوبة|الكمية|Quantity|Qty)\s*[:|\-–]?\s*([٠-٩\d,]{1,9})/i,
      /([٠-٩\d,]{1,7})\s*(?:قطعة|قطع|pcs|pieces|units)/i,
    ],
    cleanIntString,
  );
  assign(
    "minimumQuantity",
    [
      /(?:الحد الأدنى|أقل كمية|MOQ|Minimum Quantity|Min Qty)\s*[:|\-–]?\s*([٠-٩\d,]{1,9})/i,
    ],
    cleanIntString,
  );
  assign(
    "unitManufacturingCost",
    [
      /(?:تكلفة التصنيع للقطعة|تكلفة القطعة|سعر التكلفة|تكلفة التصنيع|Manufacturing Cost|Unit Cost)\s*[:|\-–]?\s*([٠-٩\d,]+(?:\.[٠-٩\d]{1,2})?)/i,
    ],
    cleanNumberString,
  );
  assign(
    "unitPrice",
    [
      /(?:سعر البيع للقطعة|سعر البيع|سعر الوحدة|Selling Price|Unit Price)\s*[:|\-–]?\s*([٠-٩\d,]+(?:\.[٠-٩\d]{1,2})?)/i,
    ],
    cleanNumberString,
  );
  assign(
    "estimatedExpenses",
    [
      /(?:مصروفات إضافية|المصروفات التقديرية|تكاليف إضافية|Estimated Expenses|Additional Expenses)\s*[:|\-–]?\s*([٠-٩\d,]+(?:\.[٠-٩\d]{1,2})?)/i,
    ],
    cleanNumberString,
  );
  assign(
    "participationValue",
    [
      /(?:قيمة المشاركة|المشاركة المطلوبة|Participation Value)\s*[:|\-–]?\s*([٠-٩\d,]+(?:\.[٠-٩\d]{1,2})?)/i,
    ],
    cleanNumberString,
  );
  assign(
    "executionDays",
    [
      /(?:مدة التنفيذ|مدة التصنيع|Execution Days|Lead Time)\s*[:|\-–]?\s*([٠-٩\d]{1,4})/i,
    ],
    cleanIntString,
  );
  assign("factoryName", [
    /(?:المصنع|الورشة|اسم المصنع|Factory(?: Name)?|Workshop)\s*[:|\-–]\s*([^\n|]{2,120})/i,
  ]);
  assign("city", [
    /(?:المدينة|المحافظة|المنطقة|City|Location)\s*[:|\-–]\s*([^\n|]{2,80})/i,
  ]);
  assign("suppliers", [
    /(?:الموردين|الموردون|المورد|Suppliers?)\s*[:|\-–]\s*([^\n|]{2,200})/i,
  ]);
  assign("customerName", [
    /(?:اسم العميل|العميل|البراند|Customer(?: Name)?|Brand)\s*[:|\-–]\s*([^\n|]{2,120})/i,
  ]);
  assign("customerContact", [
    /(?:تواصل العميل|هاتف العميل|رقم العميل|Customer Contact)\s*[:|\-–]\s*([^\n|]{3,120})/i,
  ]);
  assign("materialsStatus", [
    /(?:حالة توفر الخامات|حالة الخامات|توفر الخامات|Materials Status)\s*[:|\-–]\s*([^\n|]{2,120})/i,
  ]);
  assign("startDate", [
    /(?:موعد بدء التصنيع|تاريخ البدء|بدء التصنيع|Start Date)\s*[:|\-–]\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})/i,
  ]);
  assign("expectedEndDate", [
    /(?:موعد التسليم المتوقع|تاريخ التسليم المتوقع|تاريخ التسليم|Expected Delivery|Delivery Date)\s*[:|\-–]\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})/i,
  ]);
  assign("qualityRequirements", [
    /(?:متطلبات الجودة|معايير الجودة|الجودة|Quality Requirements)\s*[:|\-–]\s*([^\n]{2,400})/i,
  ]);
  assign("requiredAccessories", [
    /(?:الإكسسوارات المطلوبة|الإكسسوارات|Accessories|Trims)\s*[:|\-–]\s*([^\n]{2,300})/i,
  ]);
  assign("manufacturingSpecs", [
    /(?:تفاصيل التصنيع|المواصفات الفنية|Manufacturing Specs|Specs)\s*[:|\-–]\s*([^\n]{2,500})/i,
  ]);

  if (hasImageOrScannedPdf) {
    warnings.push(
      "تم إرفاق صور أو ملف PDF مصوّر. يعمل النظام حالياً بالمحلل المحلي للنصوص فقط؛ أضف GEMINI_API_KEY أو OPENAI_API_KEY في متغيرات البيئة لتفعيل الاستخراج البصري الكامل من الصور.",
    );
  }
  warnings.push(
    "وضع المحلل المحلي نشط (local_structured): تم استخراج القيم المطابقة فقط دون اختراع أي أرقام غير موجودة.",
  );

  return {
    engineMode: "local_structured",
    payload,
    warnings,
    intakeStatus: evaluateIntakeStatus(payload),
  };
}

const LLM_SYSTEM_PROMPT = `You are MADAR AI | Order Intelligence for a textile/apparel manufacturing platform (MADAR).
Extract manufacturing order details STRICTLY from the provided document text, prompt, and attached images.
CRITICAL RULES:
- NEVER invent, guess, or fabricate any number, price, quantity, date, factory name, or specification that is NOT explicitly present.
- If a field is not present, return { "value": null, "status": "missing" }.
- If a field is explicitly stated and unambiguous, return { "value": "...", "status": "confirmed", "source": "filename or prompt" }.
- If a field is ambiguous or partially inferred, return { "value": "...", "status": "review", "source": "filename or prompt" }.
- Numbers must be plain ASCII digits (no currency symbol, no commas). Dates must be YYYY-MM-DD.
Return ONLY valid JSON matching the requested keys:
titleAr, titleEn, productType, productCategory, descriptionAr, descriptionEn, fabricType, fabricComposition, fabricWeightGsm, productColors, availableSizes, sizeDistribution, targetQuantity, minimumQuantity, manufacturingSpecs, requiredAccessories, unitManufacturingCost, unitPrice, estimatedExpenses, participationValue, executionDays, factoryName, city, suppliers, customerName, customerContact, materialsStatus, startDate, expectedEndDate, finalDeliveryDate, stagesText, qualityRequirements, additionalNotes.`;

function mergeLlmJson(rawJson: string): ExtractedOrderPayload {
  const base = createEmptyExtractedPayload();
  const cleaned = rawJson
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const obj = JSON.parse(cleaned) as Record<string, unknown>;
  for (const key of Object.keys(base) as (keyof ExtractedOrderPayload)[]) {
    const entry = obj[key];
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const rec = entry as Record<string, unknown>;
      const val =
        typeof rec.value === "string" || typeof rec.value === "number"
          ? String(rec.value).trim() || null
          : null;
      const status: FieldConfidence = !val
        ? "missing"
        : rec.status === "confirmed" || rec.status === "review"
          ? rec.status
          : "review";
      base[key] = {
        value: val,
        status,
        source: typeof rec.source === "string" ? rec.source : undefined,
      };
    } else if (typeof entry === "string" || typeof entry === "number") {
      const val = String(entry).trim() || null;
      base[key] = { value: val, status: val ? "review" : "missing" };
    }
  }
  return base;
}

async function extractWithGemini(
  apiKey: string,
  files: ParsedAiFile[],
  promptNote: string,
): Promise<AiExtractionResult | null> {
  const parts: Record<string, unknown>[] = [
    { text: LLM_SYSTEM_PROMPT },
    {
      text:
        `Admin note:\n${promptNote || "(none)"}\n\n` +
        files
          .map(
            (f) =>
              `--- File: ${f.fileName} (${f.mimeType}) ---\n${f.extractedText || "(no embedded text — inspect image/PDF if attached)"}`,
          )
          .join("\n\n"),
    },
  ];

  for (const f of files) {
    if (f.mimeType.startsWith("image/") || f.mimeType === "application/pdf") {
      parts.push({
        inline_data: {
          mime_type: f.mimeType,
          data: f.data.toString("base64"),
        },
      });
    }
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    },
  );
  if (!res.ok) return null;
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const textOut = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textOut) return null;

  const payload = mergeLlmJson(textOut);
  return {
    engineMode: "gemini",
    payload,
    warnings: [],
    intakeStatus: evaluateIntakeStatus(payload),
  };
}

async function extractWithOpenAI(
  apiKey: string,
  files: ParsedAiFile[],
  promptNote: string,
): Promise<AiExtractionResult | null> {
  const content: Record<string, unknown>[] = [
    {
      type: "text",
      text:
        `Admin note:\n${promptNote || "(none)"}\n\n` +
        files
          .map(
            (f) =>
              `--- File: ${f.fileName} (${f.mimeType}) ---\n${f.extractedText || "(no embedded text)"}`,
          )
          .join("\n\n"),
    },
  ];

  for (const f of files) {
    if (f.mimeType.startsWith("image/")) {
      content.push({
        type: "image_url",
        image_url: {
          url: `data:${f.mimeType};base64,${f.data.toString("base64")}`,
        },
      });
    }
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: LLM_SYSTEM_PROMPT },
        { role: "user", content },
      ],
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const textOut = json.choices?.[0]?.message?.content;
  if (!textOut) return null;

  const payload = mergeLlmJson(textOut);
  return {
    engineMode: "openai",
    payload,
    warnings: [],
    intakeStatus: evaluateIntakeStatus(payload),
  };
}

export async function runMadarAiExtraction(
  files: ParsedAiFile[],
  promptNote: string,
): Promise<AiExtractionResult> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const llm = await extractWithGemini(geminiKey, files, promptNote);
      if (llm) return llm;
    } catch {
      // Fall back cleanly to local structured parser below.
    }
  }

  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (openAiKey) {
    try {
      const llm = await extractWithOpenAI(openAiKey, files, promptNote);
      if (llm) return llm;
    } catch {
      // Fall back cleanly to local structured parser below.
    }
  }

  return extractLocally(files, promptNote);
}
