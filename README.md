# Yunseong Lee — Researcher Personal Page

**Apple HIG + Liquid Glass** 디자인 시스템을 적용한 Yunseong Lee(서울과학기술대학교 기계설계로봇공학과 석사과정, MoAI Lab)의 개인 연구자 홈페이지입니다.  
빌드 도구 없이 순수 HTML / CSS / Vanilla JS로 구성되어 **GitHub Pages**에서 바로 호스팅됩니다.

- Live Site: https://ysl2683.github.io/
- Repository: https://github.com/YSL2683/YSL2683.github.io

---

## 섹션 구성

- **About**: 이름, 소속, 소개, 관심 분야, 링크(`Copy Email`, `GitHub`, `LinkedIn`, `MoAI Lab`), 프로필 사진
- **Recent News**: 최신 소식 목록
- **Publications**: 논문 목록 (`Abstract` 접기/펼치기, `BibTeX` 모달 지원)
- **Projects**: 프로젝트 카드 (우측 상단 `GitHub ↗` 버튼, 이미지/GIF/MP4 미디어, 기간·역할, 핵심 기여 불릿, 상세 Liquid Glass 모달 지원)
- **Education**: 학력 (서울과학기술대학교 엠블럼 포함)
- **Technical Skills**: 카테고리별 기술 스택 그룹 카드

---

## 데이터 수정 방법 (`data/profile.js`)

HTML/JS를 수정하지 않고 [`data/profile.js`](data/profile.js)의 `window.SITE_DATA` 객체만 편집하면 모든 섹션이 자동 반영됩니다.

### Rich Project 카드 추가 예시
```js
{
  eyebrow: "Research Project",
  title: "Project Title",
  period: "2026.03 – 2026.08",
  role: "Lead Developer",
  media: {
    type: "image", // "image" (PNG/JPG/GIF) 또는 "video" (MP4)
    src: "assets/project-demo.gif",
    alt: "Project demo",
  },
  description: "카드에 표시될 요약 설명",
  highlights: [
    "핵심 구현 또는 기여 내용",
    "성과 또는 마일스톤",
  ],
  details: "상세 모달에 표시할 긴 설명",
  tags: ["PyTorch", "ROS 2", "MuJoCo"],
  featured: false,
  repoUrl: "https://github.com/YSL2683/repo-name",
  repoLabel: "GitHub",
}
```

### Technical Skills 수정 예시
```js
skills: [
  { category: "Languages", items: ["Python", "C++"] },
  { category: "AI & Learning", items: ["PyTorch", "Reinforcement Learning", "Imitation Learning"] },
]
```

---

## 로컬 미리보기 & 배포

```bash
python3 -m http.server 8000
```
브라우저에서 `http://127.0.0.1:8000`으로 확인한 뒤, `main` 브랜치에 push하면 GitHub Pages에 자동 배포됩니다.
