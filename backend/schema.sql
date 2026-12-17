-- Chạy file này trong Neon SQL Editor (một lần)
CREATE TABLE IF NOT EXISTS scores (
  pid     text        NOT NULL,            -- id ẩn danh của người chơi (lưu trong trình duyệt)
  cat     smallint    NOT NULL,            -- 0 = toàn bộ 3 map, 1..3 = từng map
  ms      integer     NOT NULL,            -- thời gian (mili giây), nhỏ hơn = tốt hơn
  name    text        NOT NULL,
  updated timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pid, cat)
);
CREATE INDEX IF NOT EXISTS scores_cat_ms ON scores (cat, ms);

CREATE TABLE IF NOT EXISTS saves (
  pid     text PRIMARY KEY,
  name    text NOT NULL DEFAULT '',
  cleared smallint NOT NULL DEFAULT 0,     -- số map đã hoàn thành (0..3)
  cp      jsonb NOT NULL DEFAULT '{}',     -- checkpoint gần nhất của từng map, vd {"0":3,"1":2}
  updated timestamptz NOT NULL DEFAULT now()
);

-- (tùy chọn) dọn các dòng điểm "toàn bộ" cũ, bảng TỔNG 3 MAP giờ tự tính từ điểm từng map:
-- DELETE FROM scores WHERE cat = 0;
