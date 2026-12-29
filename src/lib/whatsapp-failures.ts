export type FailureInfo = {
  code?: number | string;
  title: string;
  explanation: string;
  details?: string;
  isPhoneIssue: boolean;
};

function friendlyForCode(code: number | string | undefined, raw: string): { title: string; explanation: string; isPhoneIssue: boolean } {
  const c = String(code ?? "");
  if (/downloading media|weblink/i.test(raw)) return {
    title: "Header image could not be downloaded",
    explanation: "Meta ma 9drch t7mmel taswira / video dyal l-template. Dkhol l Templates, dir 'Upload from PC' w 3awed jarrb.",
    isPhoneIssue: false,
  };
  if (/payment|eligibility|131042/i.test(raw) || c === "131042") return {
    title: "Payment problem on the WhatsApp account",
    explanation: "Meta ma 9drch ykhless: chof payment method f WhatsApp Manager.",
    isPhoneIssue: false,
  };
  if (/mal format/i.test(raw)) return { title: "Invalid phone format", explanation: "Format dyl ra9m ghalat.", isPhoneIssue: true };
  if (c === "131026" || /Message Undeliverable/i.test(raw)) return {
    title: "Number not reachable on WhatsApp",
    explanation: "Had ra9m ma-3andouch WhatsApp wla blocked l-business wla device offline. Verifie l-numéro wash kayn 3la WhatsApp.",
    isPhoneIssue: true,
  };
  if (c === "131030") return {
    title: "Recipient not in allowed list",
    explanation: "L-ra9m mch f l-allowed list dyl business (3adatan f development mode).",
    isPhoneIssue: true,
  };
  if (c === "133010" || c === "133000") return {
    title: "Phone not registered on WhatsApp",
    explanation: "Ra9m ma-msajjelch f WhatsApp wla deregistered.",
    isPhoneIssue: true,
  };
  if (c === "131047" || /24 hours have passed/i.test(raw)) return {
    title: "24h window expired",
    explanation: "Customer ma-jaweb-ch men ktar mn 24 sa3a — ghir templates approved li ymken t-sift.",
    isPhoneIssue: false,
  };
  if (c === "131051") return { title: "Unsupported message type", explanation: "Type dyl message ma-supported-ch l had recipient.", isPhoneIssue: false };
  if (c === "131008") return {
    title: "Missing template parameter",
    explanation: "Wahed mn template variables (customer name, product…) kan empty wakht l-send.",
    isPhoneIssue: false,
  };
  if (c === "131009") return { title: "Parameter format mismatch", explanation: "Format dyl wahed mn template variables ghalat.", isPhoneIssue: false };
  if (c === "131053" || /mimetype|codec/i.test(raw)) return { title: "Media format rejected", explanation: "File (audio/video/image) mimetype wla codec mch supported f WhatsApp.", isPhoneIssue: false };
  if (c === "132000") return { title: "Template params count mismatch", explanation: "L-3adad dyl variables li t-sift mch nafs li f l-template (mtl: 0 mqabel 3 expected).", isPhoneIssue: false };
  if (c === "132001") return { title: "Template not found", explanation: "Template ma-kayn-ch wla mch approved f had l-language.", isPhoneIssue: false };
  if (c === "132005") return { title: "Template content too long", explanation: "Translated content dyl template tjawez l-limit.", isPhoneIssue: false };
  if (c === "132007") return { title: "Template format rejected", explanation: "Template format ma-9blou-sh Meta.", isPhoneIssue: false };
  if (c === "132012" || c === "132015") return { title: "Template param format invalid", explanation: "Format dyl variable ghalat (mtl: date, currency).", isPhoneIssue: false };
  if (c === "368") return { title: "Number blocked by Meta", explanation: "Numéro dyl business temporarily blocked (policy wla quality issue).", isPhoneIssue: false };
  if (/healthy ecosystem engagement/i.test(raw)) return {
    title: "Quality limit reached",
    explanation: "Meta blocked had send 7it phone quality dyl business naqsat (bzaf users blocked wla reported messages).",
    isPhoneIssue: false,
  };
  if (/rate.?limit/i.test(raw)) return { title: "Rate limit", explanation: "T-siftet bzaf messages f wa9t qsir.", isPhoneIssue: false };
  if (/invalid.+phone|phone.+invalid/i.test(raw)) return { title: "Invalid phone format", explanation: "Format dyl ra9m ghalat (khass country code bla 00 wla spaces).", isPhoneIssue: true };
  return { title: "Unknown error", explanation: "Sabab dqi9 ma-3tah-ch Meta. Shouf raw details lta7t.", isPhoneIssue: false };
}

export function parseFailure(raw?: string | null): FailureInfo {
  if (!raw) return { title: "No reason", explanation: "WhatsApp ma 3tach 7etta sabab.", isPhoneIssue: false };
  const s = String(raw);
  try {
    const obj = JSON.parse(s);
    const err = obj?.error ?? obj;
    const code = err?.code;
    const message: string = err?.message ?? "";
    const details: string | undefined = err?.error_data?.details ?? err?.details;
    const friendly = friendlyForCode(code, message + " " + (details ?? ""));
    return {
      code,
      title: friendly.title,
      explanation: friendly.explanation,
      details: details || message || undefined,
      isPhoneIssue: friendly.isPhoneIssue,
    };
  } catch {
    const friendly = friendlyForCode(undefined, s);
    return {
      title: friendly.title,
      explanation: friendly.explanation,
      details: s.length > 240 ? s.slice(0, 240) + "…" : s,
      isPhoneIssue: friendly.isPhoneIssue,
    };
  }
}
