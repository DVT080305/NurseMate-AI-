/**
 * Automatically selects a matching default Futuristic HealthTech 3D cover image
 * based on the free-text category entered by Admin. Falls back to the generic
 * AI neural core image when no specific topic matches.
 */
export function getNotebookCover(category: string | null | undefined): {
  src: string;
  label: string;
} {
  const normalized = (category ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  if (
    /(quy trinh|vo khuan|nhiem khuan|ky thuat|tiem|truyen|cham soc|ve sinh|lam sang|procedure|aseptic)/.test(
      normalized,
    )
  ) {
    return {
      src: "/images/module-procedures-3d.jpg",
      label: "Quy trình & Kỹ thuật",
    };
  }

  if (
    /(thuat ngu|tieng anh|giai phau|sinh ly|duoc ly|tu vung|benh hoc|terminology|anatomy|english)/.test(
      normalized,
    )
  ) {
    return {
      src: "/images/module-terminology-3d.jpg",
      label: "Thuật ngữ & Học thuật",
    };
  }

  if (
    /(tinh huong|cap cuu|ca benh|trac nghiem|phan xa|sinh ton|hoi suc|scenario|case|emergency)/.test(
      normalized,
    )
  ) {
    return {
      src: "/images/module-scenarios-3d.jpg",
      label: "Tình huống lâm sàng",
    };
  }

  if (
    /(nghe nghiep|dinh huong|lo trinh|phong van|chung chi|phat trien|career|roadmap)/.test(
      normalized,
    )
  ) {
    return {
      src: "/images/module-career-3d.jpg",
      label: "Định hướng nghề nghiệp",
    };
  }

  return {
    src: "/images/ai-neural-core.jpg",
    label: "Tài liệu tổng hợp",
  };
}
