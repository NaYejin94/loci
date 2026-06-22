// Public surface of @loci/core — the framework-agnostic domain layer.
// Phase 0 begins with the pure loyalty-id helpers; engine/ports/services land here next.
export { formatCardCode, formatCouponCode } from "./loyalty/codes";
export {
  computeCheckinEarn,
  DEFAULT_CHECKIN_STAMPS,
  type StampRule,
  type EarnEffect,
} from "./engine/earning";
export { screenWorry, MAX_WORRY_LEN, type ScreenedWorry } from "./privacy/worry";
