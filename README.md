# 오늘의 말씀 · 서울드림교회

매일 바뀌는 오늘의 말씀 포스터와 서울드림교회 주일 설교를 휴대폰에서 보는 페이지예요.

- `index.html`: 페이지
- `verses.json`, `b8/`: 말씀 150구절과 포스터 배경 (2026-01-01이 1번, 150일마다 반복)
- `sermons.json`: 주일 설교 목록 (교회 홈페이지 주일설교 게시판에서 가져옴)
- `scripts/update_sermons.py`: 설교 목록 갱신 (`python3 scripts/update_sermons.py sermons.json`)
- `.github/workflows/update-sermons.yml`: 매주 일요일 밤과 월요일 새벽에 설교 목록 자동 갱신
