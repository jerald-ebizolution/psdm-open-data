/** Risk colours and thresholds shared by the server page and client components. */

/** Risk colours: high 60+, medium 35–59, low under 35. */
export const riskColor = (s: number) => (s >= 60 ? "#9E0031" : s >= 35 ? "#DE9E36" : "#8FA3C2")

export const riskLevel = (s: number) =>
  s >= 60
    ? { label: "High", bg: "#FBEAEE", fg: "#9E0031" }
    : s >= 35
      ? { label: "Medium", bg: "#FFF6E5", fg: "#6B4A00" }
      : { label: "Low", bg: "#EEF2F8", fg: "#344054" }

/** Cases at or above this score qualify for a GPPB / PCC referral. */
export const REFERRAL_THRESHOLD = 60
/** HHI above this is a highly concentrated market. */
export const HHI_HIGH = 2500
