# Yunseong Lee — Researcher Personal Page

**Apple HIG + Liquid Glass** 디자인 시스템을 적용한 Yunseong Lee(서울과학기술대학교 기계설계로봇공학과 석사과정, MoAI Lab)의 개인 연구자 홈페이지입니다.  
빌드 도구 없이 순수 HTML / CSS / Vanilla JS로 구성되어 **GitHub Pages**에서 바로 호스팅되며, **Google Sites처럼 브라우저에서 직접 편집하고 원클릭으로 배포하는 Visual Studio 편집기**가 내장되어 있습니다.

- Live Site: https://ysl2683.github.io/
- Visual Editor (소유자 전용, 토큰 인증 필요): https://ysl2683.github.io/?edit (또는 `Cmd+Shift+E`)
- Repository: https://github.com/YSL2683/YSL2683.github.io

---

## 브라우저에서 직접 편집하기 (Visual Studio)

코드를 건드리지 않고 실제 화면을 보면서 Google Sites처럼 수정할 수 있습니다. 일반 방문자에게는 편집 도구가 보이지 않으며, 편집 모드를 켤 때만 `scripts/editor.js` / `styles/editor.css`가 로드됩니다.

### 1. 편집 모드 열기 (소유자 인증 필수)
- 일반 방문자에게는 편집 버튼이 **보이지 않으며**, 편집 URL을 직접 열어도 **GitHub 저장소 쓰기 권한 인증을 통과해야만** 편집 화면이 열립니다.
- 주소 뒤에 **`?edit`** 붙여 접속 (`https://ysl2683.github.io/?edit`) 또는 단축키 **`Cmd + Shift + E`** (`Ctrl + Shift + E`)
- 공용 PC에서는 편집기 `File` 메뉴 → **`Sign Out & Lock Editor`** 로 토큰을 삭제하고 즉시 잠글 수 있습니다.

### 2. 가능한 작업
- **인라인 텍스트 편집**: 이름, 부제, 소속(줄바꿈 지원), 자기소개(드래그 시 **B** / *I* / 링크 툴바 표시), 위치, 섹션 제목, 뉴스, 학력, 관심 분야·기술 칩 직접 클릭 수정
- **사진·미디어 업로드**: 프로필 사진 교체 & 수직 위치 슬라이더, 프로젝트 커버 이미지/GIF/MP4 업로드, 학력 기관 로고 교체
- **항목·섹션 관리**: 추가(`+ Add`), 순서 변경(`↑`/`↓`), 숨김/표시, 상단 메뉴 노출 토글, 커스텀 섹션 추가(`Timeline / List`, `Card Grid`, `Rich Text`)
- **Undo / Redo & Preview**: 되돌리기/다시하기, 방문자 화면 미리보기(`Preview`), 브라우저 자동 임시저장(Draft)
- **로컬 백업**: `File` 메뉴에서 `data/profile.js` 다운로드/가져오기

### 3. 원클릭 GitHub 배포 설정 (최초 1회)
1. 상단 Visual Studio 바의 **`GitHub`** 버튼을 클릭합니다.
2. [GitHub Fine-grained Token 생성 페이지](https://github.com/settings/personal-access-tokens/new)에서:
   - **Repository access**: `Only select repositories` → `YSL2683/YSL2683.github.io` 선택
   - **Repository permissions → Contents**: `Read and write` 선택
3. 발급받은 토큰(`github_pat_...`)을 입력하고 **`Save`** 합니다. *(토큰은 해당 브라우저의 `localStorage`에만 저장되며 코드/커밋에 포함되지 않습니다.)*
4. 이후 수정 후 **`Publish`** 버튼을 누르면 업로드한 이미지와 `data/profile.js`가 **단일 Git 커밋으로 즉시 배포**되며 약 1분 뒤 사이트에 반영됩니다.

---

## 로컬 미리보기

```bash
python3 -m http.server 8000
```
브라우저에서 `http://127.0.0.1:8000` (편집 모드: `http://127.0.0.1:8000/?edit`)으로 확인합니다.
