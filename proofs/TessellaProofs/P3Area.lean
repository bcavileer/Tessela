module

public import Mathlib.Basic.Real.Basic
import Mathlib.Tactic.Ring

namespace TessellaProofs

structure Point where
  x : ℝ
  y : ℝ

def subtract (p q : Point) : Point :=
  ⟨p.x - q.x, p.y - q.y⟩

def lerp (p q : Point) (t : ℝ) : Point :=
  ⟨(1 - t) * p.x + t * q.x, (1 - t) * p.y + t * q.y⟩

def cross (u v : Point) : ℝ :=
  u.x * v.y - u.y * v.x

def twiceSignedArea (a b c : Point) : ℝ :=
  cross (subtract b a) (subtract c a)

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
