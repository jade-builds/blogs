import { shell } from './pages.mjs';

export function privateUnlockPage(root) {
  const description='비밀번호로 이 브라우저에서만 자료를 복호화합니다.';
  return shell({title:'Private',description,root,noindex:true,body:`<main id="main" class="container article-page"><header class="article-header"><span class="eyebrow">PRIVATE</span><h1>Private</h1><p class="article-lead">${description}</p></header>
<form id="private-unlock" method="post"><label for="private-password">비밀번호</label><input id="private-password" type="password" autocomplete="current-password" maxlength="256" required><button class="button" type="submit">자료 열기</button></form>
<p id="private-status" role="status"></p>
<section id="private-reader" hidden aria-label="복호화한 문서"><div class="private-controls"><button class="button" type="button" data-document="interview">면접 준비 자료</button><button class="button" type="button" data-document="company">기업 조사 자료</button><button class="button" type="button" data-lock>잠그기</button></div><iframe title="면접 준비 자료" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe></section>
<noscript>암호화된 자료를 열려면 JavaScript가 필요합니다.</noscript><script type="module" src="unlock.js"></script><link rel="stylesheet" href="private.css"></main>`});
}
