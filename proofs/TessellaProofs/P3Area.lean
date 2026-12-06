module

public import TessellaProofs.Plane
import Mathlib.Tactic.Ring

public section

namespace TessellaProofs

/--
The acute P3 branch replaces `(a, b, c)` with `(c, p, b)` and `(p, c, a)`,
where `p` lies at parameter `t` along `a`–`b`, as in `subdivideP3`.
-/
theorem acuteSubdivision_preserves_area (a b c : Point) (t : ℝ) :
    twiceSignedArea c (lerp a b t) b +
        twiceSignedArea (lerp a b t) c a =
      twiceSignedArea a b c := by
  simp [twiceSignedArea, cross, subtract, lerp]
  ring

end TessellaProofs
