# Researcher Personal Page (Apple Design System Template)

Apple Human Interface Guidelines(HIG) 및 Liquid Glass 디자인 언어를 반영한 **연구자 개인 홈페이지(Academic / Researcher Portfolio)** 정적 템플릿입니다.  
빌드 도구(Node.js, Jekyll, Hugo 등) 없이 **GitHub Pages**에서 바로 호스팅할 수 있도록 순수 HTML / CSS / Vanilla JS로 구성되어 있습니다.

A zero-build static researcher portfolio template inspired by Apple HIG, Liquid Glass materials, and `machinelearning.apple.com`, ready for direct deployment on GitHub Pages.

---

## 주요 기능 / Features

- **Apple Design System 적용**: `SF Pro` / `Apple SD Gothic Neo` 타이포그래피, 타이트한 자간(`-0.025em ~ -0.03em`), 고대비 서피스, Liquid Glass 네비게이션 및 모달.
- **단일 데이터 파일 관리 (`data/profile.js`)**: HTML을 건드리지 않고 프로필, 논문, 프로젝트, 뉴스, 경력, 수상 내역을 한 파일에서 수정.
- **논문 필터 & 검색**: Conference / Journal / Preprint 세그먼트 필터와 실시간 키워드 검색.
- **Abstract 토글 & BibTeX 모달**: 초록 접기/펼치기, Liquid Glass BibTeX 모달 및 원클릭 클립보드 복사.
- **다크/라이트 모드**: 시스템 설정 자동 연동 및 헤더 토글(설정 자동 저장).
- **접근성 대응**: `prefers-reduced-transparency`, `prefers-reduced-motion`, 키보드 내비게이션(`Escape` 닫기, Focus Ring), 인쇄 친화적 스타일(`@media print`).
- **GitHub Pages 즉시 배포**: `.nojekyll` 포함, `fetch()` 없이 `window.SITE_DATA`를 사용해 로컬 `file://` 및 GitHub Pages 모두에서 정상 동작.

---

## 디렉터리 구조 / Structure

```text
researcher-page/
├── .nojekyll
├── .gitignore
├── DESIGN.md                 # 적용된 Apple Design 토큰 명세
├── README.md
├── index.html                # 메인 HTML
├── data/
│   └── profile.js            # [여기만 수정] 프로필, 논문, 프로젝트, 경력 데이터
├── styles/
│   ├── tokens.css            # 색상, 타이포그래피, Liquid Glass, 모션 토큰
│   └── main.css              # 레이아웃 및 컴포넌트 스타일
├── scripts/
│   └── app.js                # 렌더링, 필터, 모달, 다크모드, 스크롤 스파이
└── assets/
    ├── avatar-placeholder.svg # 프로필 사진 교체용 기본 이미지
    ├── paper-1.svg            # 논문 대표 썸네일 샘플 1
    ├── paper-2.svg            # 논문 대표 썸네일 샘플 2
    └── paper-3.svg            # 논문 대표 썸네일 샘플 3
```

---

## 빠른 시작 & 커스터마이징 / Quick Start

### 1. 개인 정보 수정
[`data/profile.js`](data/profile.js) 파일의 `window.SITE_DATA` 객체를 본인 정보로 수정하세요.

- `profile`: 이름, 소속, 소개글, 이메일, 연구 분야, 외부 링크(Google Scholar, GitHub, ORCID, LinkedIn, CV)
- `news`: 최신 소식 목록
- `publications`: 논문 목록 (`category`: `"conference"`, `"journal"`, `"preprint"`) — `highlightAuthors`에 지정한 이름은 저자 목록에서 자동으로 굵게 표시됩니다.
- `projects`: 주요 연구 프로젝트 / 오픈소스 코드베이스 (Bento 카드)
- `education`, `experience`, `awards`, `service`: 학력, 경력, 수상, 학술 활동

### 2. 이미지 & CV 파일 교체
- 프로필 사진: `assets/`에 이미지(예: `avatar.jpg`)를 넣고 `profile.avatar` 경로를 변경하세요.
- 논문 썸네일: 16:10 비율 이미지를 `assets/`에 추가하고 각 논문의 `thumbnail` 값을 수정하세요.
- CV PDF: `assets/cv.pdf`로 업로드하고 `profile.links`의 CV URL을 `"assets/cv.pdf"`로 지정하세요.

### 3. 로컬 미리보기
```bash
python3 -m http.server 8765
```
브라우저에서 `http://localhost:8765` 를 엽니다.

---

## GitHub Pages 배포 방법 / Deploy to GitHub Pages

1. GitHub에 **`<username>.github.io`** 이름으로 새 Public 저장소를 생성합니다.
2. 이 폴더의 내용을 `main` 브랜치에 push합니다.
   ```bash
   git add .
   git commit -m "Initial Apple-style researcher page"
   git remote add origin https://github.com/<username>/<username>.github.io.git
   git push -u origin main
   ```
3. GitHub 저장소의 **Settings → Pages → Source**에서 **Deploy from a branch** → **`main` / `/ (root)`** 를 선택하고 저장합니다.
4. 약 1분 뒤 `https://<username>.github.io` 에서 확인할 수 있습니다.

> `gh` CLI가 설치·로그인되어 있다면 아래 명령으로도 생성과 배포를 한 번에 할 수 있습니다.
> ```bash
> gh repo create <username>.github.io --public --source=. --remote=origin --push
> ```
