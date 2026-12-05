# 임재원 · Engineering Notebook

경력의 나열보다 **관찰 → 판단 → 변경 → 검증**을 읽게 하는 웹 포트폴리오 V1입니다. 기존 블로그·포트폴리오는 건드리지 않은 독립 프로젝트입니다.

## 이번에 만든 것
- 경력의 흐름을 보여주는 반응형 메인, 대표 사례 3개와 상세 페이지.
- 경험 노트, 주제/텍스트 검색, 읽기 목차, RSS.
- Markdown 파일 기반 원본. VS Code 등 텍스트 에디터와 Codex로 수정 가능.
- 로컬 웹 에디터: 글 열기·새 초안·본문 미리보기·파일 저장·휴지통 이동.
- 정적 HTML 빌드, 초안 제외, 테스트와 내부 링크 검사. 외부 npm 의존성 없음.
- GitHub Pages 정적 배포 workflow (활성화 후 main 자동 배포·수동 실행). 저장소는 사용자 승인으로 공개 전환했습니다. Pages를 활성화했으며 기존 블로그는 변경하지 않습니다.

## 버전 기준
- 저장소: https://github.com/jade-builds/blogs
- 사용자 승인 기준본: `v1.0.0`. 현재 디자인과 본문을 고정합니다.
- 이후 작업은 별도 브랜치에서 검증하고, V1 태그는 이동하지 않습니다.
- 변경 기록: [CHANGELOG.md](CHANGELOG.md).
- 후속 작업과 선택 사항: [docs/next-steps.md](docs/next-steps.md).
- `.github/workflows/validate.yml`은 push/PR마다 자동 검증만 실행하며 배포하지 않습니다.

## 실행
Node.js 22 이상만 필요합니다. 의존성 설치가 필요하지 않습니다.

```sh
git clone https://github.com/jade-builds/blogs.git
cd blogs
npm run dev
```

- 사이트: http://127.0.0.1:4321/
- 로컬 글 편집: http://127.0.0.1:4321/studio/
- 종료: Ctrl+C. `PORT=4322 npm run dev`로 포트 변경.
- 수정 후 브라우저 새로고침으로 반영. HMR은 없습니다.

## 내용 편집
`content/cases/`는 경력 사례, `content/notes/`는 경험/기술 글입니다. **dist는 생성물이므로 직접 편집하지 않습니다.**

```sh
npm run new -- next-story
npm run content:status
# content/notes/next-story.md 편집
npm test
npm run build
npm run check
```

메타데이터는 `key: JSON값` 형태의 제한된 frontmatter입니다. 일반 YAML 전체를 지원하지 않습니다.

```md
---
title: "글 제목"
summary: "목록에서 보여 줄 한 문장"
category: "운영의 기준"
period: "2026 경험 정리"
tags: ["Java", "운영"]
order: 3
draft: true
---
## 배경

본문을 씁니다.
```

문단, ##~#### 제목, 목록, 링크, 굵게, 인용, 표, 코드 블록을 지원합니다. 원시 HTML/이미지/MDX는 지원하지 않습니다. `draft: true`인 파일은 빌드되지 않습니다. 공개 대상으로 검토한 뒤 false로 바꿉니다. 로컬 에디터는 수정 전 원문을 `.trash/`에 보관하며 삭제도 이동으로 처리합니다. 마지막 공개 사례의 삭제는 홈 유지를 위해 제한합니다. 파일 편집기의 직접 삭제는 Git으로 관리하세요.

## 로컬 전용 Private 메뉴

`npm run dev`를 실행하고 http://127.0.0.1:4321/ 의 마지막 메뉴 **Private**에서 로그인합니다. 사용자 이름은 `PRIVATE_ID` (미설정 시 `owner`)입니다. `PRIVATE_ID`는 영문·숫자·점·밑줄·하이픈 1~64자를 허용합니다. 로컬 실행 시 `PRIVATE_PW` 환경변수를 지정하면 저장된 비밀번호보다 우선합니다. GitHub Actions에 등록한 Secret은 로컬에 동기화되지 않습니다.

현재 zsh 터미널에서 비밀번호를 화면과 셸 히스토리에 남기지 않고 지정하려면:

```zsh
read -rs 'PRIVATE_PW?Private 비밀번호(12자 이상): ' && PRIVATE_ID=local-user PRIVATE_PW="$PRIVATE_PW" npm run dev
unset PRIVATE_PW
```

`PRIVATE_PW` 없이 실행할 경우에는 `npm run private:password`를 한 번 실행해 비밀번호를 두 번 입력합니다. 입력은 터미널에 표시되지 않습니다. 저장된 비밀번호와 별개로 사용자 이름만 바꾸려면 `PRIVATE_ID=local-user npm run dev`를 사용합니다.

비밀번호는 원문 대신 사용자 홈의 `~/.config/jade-notebook/private-auth.json`에 소금값과 함께 scrypt 검증값으로 저장됩니다(파일 권한 0600). 서버를 재시작해도 유지되며, 변경은 같은 명령을 다시 실행하면 즉시 적용됩니다. 브라우저가 이전 로그인 정보를 기억하면 새 비공개 창에서 다시 접속하세요.

- 자료는 Git에서 제외되는 `_private/interview/interview.html`, `_private/interview/company.html`에 넣습니다. 두 HTML 사이 링크에는 이 상대 파일명을 사용합니다.
- 개발 서버는 이 Mac의 루프백 주소에서만 열립니다. 메뉴와 자료 URL 모두 공개 `dist/`에 포함되지 않으며, 편집기와 달리 Private 경로는 읽기 전용이며 서버 인증이 필요합니다.
- 이 메뉴는 원격 접속용 기능이 아닙니다. 개발 서버를 터널·리버스 프록시로 외부에 노출하거나 자료를 `content/`, `dist/`에 복사하지 마세요.

### GitHub Pages의 암호화된 Private 자료

공개 빌드는 `encrypted/interview.json`이 있을 때만 마지막에 **Private** 링크를 추가합니다. 브라우저가 비밀번호로 복호화하며, `PRIVATE_ID`는 사용하지 않습니다. 서버 로그인 기능이 아니므로 누구나 암호화 파일을 내려받아 비밀번호를 추측할 수 있습니다. 다른 곳에 쓰지 않는 길고 무작위인 비밀번호를 사용하세요.

macOS에서 매번 입력하지 않으려면, 최초 한 번 아래 명령을 실행하고 GitHub Actions의 `PRIVATE_PW`와 같은 값(최소 10자)을 입력합니다. `-w`는 명령의 마지막에 두고 비밀번호를 뒤에 붙이지 않습니다. 기존 키체인 항목을 고칠 때만 `-U`를 `-w` 앞에 추가합니다.

```zsh
security add-generic-password -a "$(id -un)" -s jade-notebook.github-pages.private-pw -w
```

이후에는 `npm run private:seal`로 암호화합니다. 키체인이 접근 승인 창을 띄우면 권한을 확인하세요. 이 명령은 파일을 생성할 뿐 Git에 올리거나 배포하지 않습니다.

키체인을 사용하지 않거나 의도적으로 비밀번호를 교체하는 경우에는 `PRIVATE_PW`를 한 번 입력해 실행할 수 있습니다. 10자를 쓴다면 비밀번호 관리자가 생성한 무작위 값을 사용하세요.

```zsh
read -rs 'PRIVATE_PW?GitHub PRIVATE_PW와 같은 값: ' && PRIVATE_PW="$PRIVATE_PW" npm run private:seal
unset PRIVATE_PW
```

커밋할 파일은 암호화된 `encrypted/interview.json`뿐입니다. 원본 HTML과 비밀번호는 커밋하지 않습니다. Pages 배포는 Actions의 `PRIVATE_PW`로 암호화 파일을 검증한 후에만 진행됩니다. 비밀번호를 바꿔도 이미 내려받은 파일이나 Git 기록에서 이전 암호화본을 회수할 수는 없습니다.

## 비공개 초안과 검토 자동화

```sh
npm run draft -- my-next-story  # _private/drafts/notes/에 비공개 초안
# 텍스트 에디터로 실제 내용을 작성
npm run review -- my-next-story
npm run verify
```

검토한 원문 hash와 사실·기밀·공개 승인 확인이 모두 있어야 `prepare`로 공개 원본을 준비할 수 있습니다. 명령은 Git push나 외부 발행을 하지 않습니다. `_private`는 빌드와 로컬 에디터 목록에서도 제외되며, 기존 `new`/로컬 에디터가 만드는 `content/` 초안과 다릅니다.

[사용법과 기존 글 수정](docs/editorial-workflow.md) · [Codex 초안 작성 요청 양식](docs/prompts/draft-note.md)

## Codex로 이어가기
AGENTS.md와 docs/automation.md에 초안 생성·검증·발행 분리 규칙이 있습니다. 이 샘플에는 예약 작업이나 외부 블로그 자동 발행을 연결하지 않았습니다. API 키도 필요하지 않습니다.

## 배포
정적 산출물은 `dist/`뿐입니다. `SITE_URL=https://your-domain.example npm run build`로 RSS 절대 주소와 sitemap을 생성합니다. URL 미지정 시 https://jade-builds.github.io/blogs 주소를 사용합니다. 로컬 미리보기의 탐색 경로는 /로 유지합니다. 로컬 에디터, 원천 자료, 백업과 쓰기 API는 배포되지 않습니다.

GitHub Pages: 공개 저장소와 GitHub Actions 배포를 사용합니다. 배포 주소는 https://jade-builds.github.io/blogs/ 이며 배포 완료 여부는 Actions에서 확인합니다. 처음 구성할 때는 Settings → Pages → Source를 GitHub Actions로 지정한 뒤, Actions의 Deploy portfolio를 main에서 수동 실행합니다. 이후 main 변경은 자동 배포됩니다. 사용자 사이트와 프로젝트 하위 경로 모두 상대 링크로 동작합니다. 첫 저장소 생성·공개 전 기밀 검토가 필요합니다. [GitHub 공식 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)에 따르면 GitHub Free의 public 저장소에서 Pages를 사용할 수 있습니다. 무료 범위·제한은 변경될 수 있으므로 최종 호스팅 선택 시 확인하세요.

Sites의 owner-private 샘플 배포와 GitHub Pages의 public 배포는 서로 별개입니다. 지금 만든 것은 샘플이며 기존 블로그 교체가 아닙니다.

## 구조
```
content/          Markdown 원본
src/              페이지 템플릿·스타일·Markdown 변환·로컬 편집 UI
scripts/          build / dev / check / 새 글
tests/            파일 편집·안전성·변환 테스트
docs/             내용 기준·자동화·검증 기록
dist/             정적 배포 산출물
```

## 작성·발행 기준
[초안 → 검토 → 발행 → 회수 절차](docs/publishing.md)와 [콘텐츠 보강 계획](docs/content-roadmap.md)을 참고하세요. `draft: true`는 사이트 빌드에서만 제외되며, 공개 저장소에 커밋한 초안·과거 이력까지 숨기지 않습니다.

## 다음 단계
V1 기준본 보존 → 자동 검증 정비 → 호스팅/공개 범위 결정 → 실제 블로그 글 이관/URL 정책 → 필요 시 초안 자동 생성과 발행 승인 흐름 연결. 공개 CMS, 멀티유저 인증, 예약 발행, 기존 글 마이그레이션은 이번 범위가 아닙니다.
