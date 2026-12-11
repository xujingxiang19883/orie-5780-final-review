'use strict';

const mathEscape = text => text.replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[ch]));
const texWords = {
  exp:'\\exp', ln:'\\ln', log:'\\log', sqrt:'\\sqrt', sin:'\\sin', cos:'\\cos',
  min:'\\min', max:'\\max', det:'\\det', tr:'\\operatorname{tr}', sign:'\\operatorname{sign}',
  Var:'\\operatorname{Var}', Cov:'\\operatorname{Cov}', diag:'\\operatorname{diag}',
  softmax:'\\operatorname{softmax}', ReLU:'\\operatorname{ReLU}', Bin:'\\operatorname{Bin}',
  Binomial:'\\operatorname{Binomial}', Beta:'\\operatorname{Beta}', Gini:'\\operatorname{Gini}',
  argmax:'\\arg\\max', argmin:'\\arg\\min', floor:'\\operatorname{floor}', sigmoid:'\\operatorname{sigmoid}',
  TP:'\\mathrm{TP}', TN:'\\mathrm{TN}', FP:'\\mathrm{FP}', FN:'\\mathrm{FN}',
  TPR:'\\mathrm{TPR}', FPR:'\\mathrm{FPR}', SSE:'\\mathrm{SSE}', NLL:'\\mathrm{NLL}',
  EOS:'\\mathrm{EOS}', OOB:'\\mathrm{OOB}', sd:'\\mathrm{SD}', bias:'\\mathrm{Bias}'
};
const texChars = {
  '−':'-', '×':'\\times', '·':'\\cdot', '÷':'\\div', '±':'\\pm', '∓':'\\mp',
  '≤':'\\le', '≥':'\\ge', '≠':'\\ne', '≈':'\\approx', '≡':'\\equiv', '≲':'\\lesssim',
  '∼':'\\sim', '→':'\\to', '←':'\\gets', '↦':'\\mapsto', '⇒':'\\Rightarrow',
  '∞':'\\infty', '∈':'\\in', '∉':'\\notin', '⊂':'\\subset', '⊆':'\\subseteq',
  '∑':'\\sum', '∏':'\\prod', '∇':'\\nabla', '∂':'\\partial', '√':'\\sqrt',
  'ℝ':'\\mathbb{R}', 'ℤ':'\\mathbb{Z}', 'ℕ':'\\mathbb{N}', 'ℓ':'\\ell',
  '⊤':'\\top', '⊥':'\\perp', '∝':'\\propto', '⊗':'\\otimes', '∪':'\\cup', '∩':'\\cap',
  '∣':'\\mid', 'ǀ':'\\vert', '∥':'\\Vert', '‖':'\\Vert', '…':'\\ldots', '⋯':'\\cdots',
  '½':'\\frac{1}{2}', '¼':'\\frac{1}{4}', '¾':'\\frac{3}{4}',
  '⅓':'\\frac{1}{3}', '⅔':'\\frac{2}{3}', '⅕':'\\frac{1}{5}', '⅙':'\\frac{1}{6}',
  '⅛':'\\frac{1}{8}', '⅜':'\\frac{3}{8}', '⅝':'\\frac{5}{8}', '⅞':'\\frac{7}{8}',
  'θ':'\\theta', 'α':'\\alpha', 'β':'\\beta', 'γ':'\\gamma', 'δ':'\\delta', 'ε':'\\epsilon',
  'η':'\\eta', 'ζ':'\\zeta', 'λ':'\\lambda', 'μ':'\\mu', 'ν':'\\nu', 'ξ':'\\xi',
  'π':'\\pi', 'ρ':'\\rho', 'σ':'\\sigma', 'τ':'\\tau', 'φ':'\\phi', 'ϕ':'\\varphi',
  'ψ':'\\psi', 'ω':'\\omega', 'Δ':'\\Delta', 'Σ':'\\Sigma', 'Φ':'\\Phi', 'Λ':'\\Lambda', 'Π':'\\Pi',
  'ŷ':'\\hat{y}', 'Ŷ':'\\hat{Y}', 'ĝ':'\\hat{g}', 'ĥ':'\\hat{h}', 'â':'\\hat{a}', 'ẑ':'\\hat{z}',
  'ȳ':'\\bar{y}', 'x̄':'\\bar{x}', 'h̄':'\\bar{h}', 'ẋ':'\\dot{x}', 'x̂':'\\hat{x}',
  'R̂':'\\hat{R}', 'm̂':'\\hat{m}', 'v̂':'\\hat{v}', 'f̂':'\\hat{f}', 'p̂':'\\hat{p}',
  'x̃':'\\tilde{x}', 'θ̂':'\\hat{\\theta}', '%':'\\%', '&':'\\&', '#':'\\#'
};
const scriptChars = Object.fromEntries([
  ...[...'₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎'].map((c,i)=>[c,['_',[...'0123456789+-=()'][i]]]),
  ...[...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾'].map((c,i)=>[c,['^',[...'0123456789+-=()'][i]]]),
  ...Object.entries({ᵢ:'i',ⱼ:'j',ₖ:'k',ₗ:'l',ₘ:'m',ₙ:'n',ₚ:'p',ₛ:'s',ₜ:'t',ᵤ:'u',ᵥ:'v',ₓ:'x',ₐ:'a',ₑ:'e',ₕ:'h',ₒ:'o',ᵣ:'r',ᵦ:'\\beta',ᵧ:'\\gamma'}).map(([c,x])=>[c,['_',x]]),
  ...Object.entries({ᵀ:'\\mathsf{T}',ᵗ:'t',ʲ:'j',ᵖ:'p',ᵈ:'d',ᶜ:'c',ᶠ:'f',ᵐ:'m',ˢ:'s',ᵏ:'k',ⁿ:'n',ʰ:'h',ᵃ:'a',ᵇ:'b'}).map(([c,x])=>[c,['^',x]])
]);
const mathGlyphs = new Set([...Object.keys(texChars),...Object.keys(scriptChars)]);
const literalMath = new Set([...'()+-*/=<>^_[]{}|,;:\'′″%']);
const compounds = /^(?:[A-Z]{2,4}|[wxyzuv]{2,3}|(?:a|n)[wxyzuvp]|[PWUXSVABQKGHNZ][xwyzuvahre]|[xyzwuv][RGBHLDQ]|[A-Z][A-Z][a-z][A-Z]|aa|jj|ij|ik|jk|rn|ny|sz|aw)$/;
const latin = /^[A-Za-z]+$/;
const numberToken = /^(?:\d+(?:\.\d+)?|\.\d+)$/;
const digitOrLetter = /^[A-Za-z0-9]/;
const mathFunctions = new Set([...Object.keys(texWords),...'PEfghkprs zLJRFQσφϕ'.replace(' ','')]);
const textualOperands = new Set(['positive','negative','marked','flagged','flag','watermarked','data','sum','noise','variance','bias','score']);
const relation = new Set(['=','<','>','≤','≥','≠','≈','≡','≲']);
const atomsBoundary = new Set([...relation,...'+-−×·÷*↦←→⇒,;:∈∉⊂⊆∼∝']);
const openClose = {'(':')','[':']','{':'}'};
const isOpen = c => Object.hasOwn(openClose,c);
const isClose = c => c === ')' || c === ']' || c === '}';
const edgeSign = /^[+−-]$/;
const essentialGlyph = /[≤≥≠≈≡≲∞∈∉⊂⊆∑∏∇∂√ℝℤℕ⊤⊥∝⊗‖∥½¼¾⅓⅔⅕⅙⅛⅜⅝⅞θɑαβγδεηζλμνξπρστφϕψωΔΣΦΛΠŷŶĝĥâẑȳẋ]/u;
const tokenizer = /(?:\d+(?:\.\d+)?|\.\d+)|(?:[A-Za-z]+(?:[\u0300-\u036f])?)|(?:[\p{L}][\u0300-\u036f])|[^\S\r\n]+|\r?\n|./gu;

function splitAtTop(tokens, predicate) {
  const parts = [[]];
  let depth = 0;
  for (const token of tokens) {
    if (isOpen(token)) depth++;
    if (isClose(token)) depth--;
    if (depth === 0 && predicate(token)) parts.push([]);
    else parts[parts.length-1].push(token);
  }
  return parts;
}

function matrixTex(tokens) {
  if (tokens[0] !== '[' || tokens.at(-1) !== ']') return null;
  const rows = splitAtTop(tokens.slice(1,-1),token => token === ',');
  if (rows.length < 2 || rows.some(row => row[0] !== '[' || row.at(-1) !== ']')) return null;
  const cells = rows.map(row => splitAtTop(row.slice(1,-1),token => token === ','));
  if (cells.some(row => row.length !== cells[0].length || row.some(cell => !cell.length))) return null;
  return '\\begin{bmatrix}'+cells.map(row => row.map(cell => formatTex(cell)).join(' & ')).join(' \\\\ ')+'\\end{bmatrix}';
}

function groupEnd(tokens,start) {
  const closing = [];
  for (let pos=start;pos<tokens.length;pos++) {
    const token=tokens[pos];
    if (isOpen(token)) closing.push(openClose[token]);
    else if (isClose(token)) {
      if (closing.pop() !== token) return -1;
      if (!closing.length) return pos;
    }
  }
  return -1;
}

function plainTex(token) {
  if (Object.hasOwn(texWords,token)) return texWords[token];
  if (Object.hasOwn(texChars,token)) return texChars[token];
  if (Object.hasOwn(scriptChars,token)) return scriptChars[token][1];
  if (token === '′' || token === "'") return '\\prime';
  if (token === '″') return '\\prime\\prime';
  if (token === '{') return '\\{';
  if (token === '}') return '\\}';
  if (token === '|') return '\\mid';
  if (token.endsWith('\u0302')) return '\\hat{'+plainTex(token.slice(0,-1))+'}';
  if (token.endsWith('\u0304')) return '\\bar{'+plainTex(token.slice(0,-1))+'}';
  if (token.endsWith('\u0303')) return '\\tilde{'+plainTex(token.slice(0,-1))+'}';
  if (textualOperands.has(token)) return '\\mathrm{'+token+'}';
  return token;
}

function withExponentSubscript(tokens, value, start) {
  if (!/^[A-Za-zα-ωΑ-Ω]$/.test(tokens[start])) return {value,end:start+1};
  let end=start+1;
  const sub=[];
  while (scriptChars[tokens[end]]?.[0]==='_') sub.push(scriptChars[tokens[end++]][1]);
  return {value:sub.length ? value+'_{'+sub.join(' ')+'}' : value,end};
}

function readMathAtom(tokens, start) {
  const tok=tokens[start];
  if (tok === undefined) return null;
  let index=start+1;
  let tex=plainTex(tok), unwrapped=tex;
  if ((tok==='∂' || tok==='@d') && tokens[index] && /^\p{L}\p{M}?$/u.test(tokens[index])) {
    const operand=readMathAtom(tokens,index);
    tex=(tok==='∂'?'\\partial':'\\mathrm{d}')+' '+operand.tex;
    unwrapped=tex;
    index=operand.end;
  } else if (isOpen(tok)) {
    const end=groupEnd(tokens,start);
    if (end>=0) {
      const matrix = matrixTex(tokens.slice(start,end+1));
      const contents=formatTex(tokens.slice(start+1,end));
      tex=matrix??('\\left'+plainTex(tok)+' '+contents+' \\right'+plainTex(tokens[end]));
      unwrapped=tok==='(' ? contents : tex;
      index=end+1;
    }
  } else if ((tok==='‖'||tok==='∥'||tok==='|'||tok==='ǀ') && tokens.slice(index).includes(tok)) {
    const end = tokens.indexOf(tok,index);
    const bar=tok==='|'||tok==='ǀ'?'|':'\\Vert';
    tex='\\left'+bar+' '+formatTex(tokens.slice(index,end))+' \\right'+bar;
    unwrapped=tex;
    index=end+1;
  } else if (tok==='√') {
    const operand=readMathAtom(tokens,index);
    if (operand&&!atomsBoundary.has(tokens[index])) {
      tex='\\sqrt{'+operand.unwrapped+'}';
      unwrapped=tex;
      index=operand.end;
    } else {
      tex='\\sqrt{}';
      unwrapped=tex;
    }
  }

  const modifiers={'_':[], '^':[]};
  while (index<tokens.length) {
    const next=tokens[index];
    const shorthand=scriptChars[next];
    if (shorthand) {
      modifiers[shorthand[0]].push(shorthand[1]);
      index++;
    } else if ((next==='_'||next==='^') && tokens[index+1] && !isClose(tokens[index+1])) {
      let neg='';
      let startOfScript=index+1;
      if (edgeSign.test(tokens[startOfScript])) {
        neg=plainTex(tokens[startOfScript]);
        startOfScript++;
      }
      const base=tokens[startOfScript];
      if (!base) break;
      const end=isOpen(base)?groupEnd(tokens,startOfScript):-1;
      if (end>=0) {
        modifiers[next].push(neg+formatTex(tokens.slice(startOfScript+1,end)));
        index=end+1;
      } else {
        const exponent = next==='^'
          ? withExponentSubscript(tokens,plainTex(base),startOfScript)
          : {value:plainTex(base),end:startOfScript+1};
        modifiers[next].push(neg+exponent.value);
        index=exponent.end;
      }
    } else if (next==='′'||next==='″'||next==="'") {
      modifiers['^'].push(plainTex(next));
      index++;
    } else break;
  }
  const additions = Object.entries(modifiers).filter(([,values])=>values.length)
    .map(([kind,values])=>kind+'{'+values.join(' ')+'}').join('');
  if (additions) {
    tex+=additions;
    unwrapped=tex;
  }

  if (mathFunctions.has(tok) && isOpen(tokens[index])) {
    const operand=readMathAtom(tokens,index);
    tex+=' '+operand.tex;
    unwrapped=tex;
    index=operand.end;
  }
  return {tex,unwrapped,end:index};
}

function formatTex(tokens) {
  const parts=[];
  for (let index=0;index<tokens.length;) {
    const head=tokens[index];
    const atom=readMathAtom(tokens,index);
    index=atom.end;
    if (tokens[index]==='/' && !atomsBoundary.has(head) && tokens[index+1] && !atomsBoundary.has(tokens[index+1]) && !isClose(tokens[index+1])) {
      const denominator=readMathAtom(tokens,index+1);
      parts.push('\\frac{'+atom.unwrapped+'}{'+denominator.unwrapped+'}');
      index=denominator.end;
      continue;
    }
    const value = atom.tex;
    if (head===',') parts.push(',\\,');
    else if (head==='/' ) parts.push('/');
    else parts.push(value);
  }
  return parts.join(' ');
}

function mathToken(token, position, tokens) {
  if (/^[^\S\r\n]+$/.test(token)) return true;
  if (numberToken.test(token)||mathGlyphs.has(token)||literalMath.has(token)) return true;
  if (token==='@d'||Object.hasOwn(texWords,token)||/^[A-Za-z](?:[\u0300-\u036f])?$/.test(token)) return true;
  if (tokens[position-1]==='_' && /^(?:max|min|eff|FP|FN|out|in|true|null|old|new|train|test|data|hat|Bayes|val|dil)$/.test(token)) return true;
  if (textualOperands.has(token)&&/^[([,|]$/.test(tokens[position-1]??'')&&/^[\])|,]$/.test(tokens[position+1]??'')) return true;
  return latin.test(token)&&compounds.test(token)&&!(/^(?:PCA|CNN|MLP|RBF|SVM|MAP|MLE|ERM|IID|KNN|GD|SGD|PDF|CART|AE|DAE|LM|FFN|CV|QKV|HW|TF|IDF)$/.test(token));
}

function validCandidate(text, tokens) {
  if (tokens.length===1) {
    return /^(?:[xyzuvw]|[θηαλγδεσμρπ]|[ŷŶĝĥẑ]|ℝ|∞|[≤≥≠≈½¼¾⅓⅔⅕⅙⅛⅜⅝⅞])$/u.test(text);
  }
  if (/^(?:\([a-dA-D]\)|\d+\s*%|\d+[A-Z]|\d+|[XYZWABC]\s+[XYZWABC]|[A-D](?:\/[A-D])+)$/.test(text)) return false;
  if (/^[-+]?\.\d+$/.test(text)) return false;
  if (!tokens.some(t=>numberToken.test(t)||digitOrLetter.test(t)||essentialGlyph.test(t))) return false;
  const containsMath = tokens.some(t=>relation.has(t)||Object.hasOwn(scriptChars,t)) ||
    /[×·÷→↦≈∈∑∏∇√∂ℝ∝∣]/u.test(text) ||
    /[\da-zα-ω)]\s*[/+−*^_]\s*[\dA-Za-zα-ω([]/u.test(text) ||
    /(?:\d|[xyzuvwα-ω])[,;]\s*(?:[+−-]?\d|[xyzuvwα-ω])/u.test(text) ||
    /(?:\b(?:[A-Zfghkprs]|log|ln|tr|sign|sigmoid|Var|Cov|ReLU|exp|min|max|Beta|diag|softmax)\s*\()/u.test(text) ||
    /[[({]\s*[+−-]?\d/.test(text) ||
    /(?:[‖∥]|[|ǀ].+[|ǀ])/u.test(text) ||
    /[1-9][eE][−+-]\d/.test(text);
  return containsMath;
}

function mathChunks(text) {
  const explicit = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
  const pieces=[];
  let from=0;
  for (const found of text.matchAll(explicit)) {
    pieces.push(...plainMathChunks(text.slice(from,found.index)));
    pieces.push({source:found[0],tex:found[1]??found[2],display:found[2]!==undefined});
    from=found.index+found[0].length;
  }
  pieces.push(...plainMathChunks(text.slice(from)));
  return pieces;
}

function lexMath(text) {
  const pieces=[];
  for (const found of text.matchAll(tokenizer)) {
    const word=found[0], index=found.index;
    const before=text[index-1], after=text[index+word.length];
    const put=(token,offset=0,length=token.length)=>pieces.push({token,index:index+offset,length});
    if (/^d[Lwyxzbvc]$/.test(word)&&(before==='/'||after==='/')) {
      put('@d',0,1);
      put(word[1],1);
      continue;
    }
    const joinedFunction = word.match(/^([a-zA-Z])((?:exp|ln|log|Var|Cov|softmax|ReLU))$/);
    if (joinedFunction) {
      put(joinedFunction[1]);
      put(joinedFunction[2],1);
      continue;
    }
    if (before==='_' && /^[a-z][A-Z][A-Za-z]?$/.test(word)) {
      put(word[0]);
      put(word.slice(1),1);
      continue;
    }
    if (before==='_' && /^[A-Z][xywzhv]$/.test(word)) {
      put(word[0]);
      put(word[1],1);
      continue;
    }
    put(word);
  }
  return pieces;
}

function plainMathChunks(text) {
  const matches=lexMath(text);
  const tokens=matches.map(match=>match.token);
  const output=[];
  let from=0;
  for (let start=0;start<tokens.length;start++) {
    const first=tokens[start];
    if (!mathToken(first,start,tokens) || /^\s+$/.test(first) || isClose(first) || /^[,;:./%=_^'"′″]$/.test(first)) continue;
    let end=start+1;
    while (end<tokens.length && mathToken(tokens[end],end,tokens)) end++;
    while (end>start && /^\s*$|^[,;:=<>+−\-*/_^']$/.test(tokens[end-1])) end--;
    let depth=0, balancedEnd=start;
    for (let j=start;j<end;j++) {
      if (isOpen(tokens[j])) depth++;
      if (isClose(tokens[j])) depth--;
      if (depth<0) break;
      if (depth===0) balancedEnd=j+1;
    }
    end=balancedEnd;
    while (end>start && /^\s*$|^[,;:=<>+−\-*/_^']$/.test(tokens[end-1])) end--;
    if (end<=start) continue;
    if (edgeSign.test(first) && first==='-' && matches[start].index>0 && /[A-Za-z]/.test(text[matches[start].index-1])) continue;
    const startOffset=matches[start].index;
    const endOffset=matches[end-1].index+matches[end-1].length;
    const fragment=text.slice(startOffset,endOffset);
    const significant=tokens.slice(start,end).filter(t=>!/^\s*$/.test(t));
    if (!validCandidate(fragment,significant)) continue;
    const equals=splitAtTop(significant,t=>t==='=');
    const independentTerms = splitAtTop(significant,t=>[';',':',',','≈','≤','≥','<','>','⇒','→'].includes(t));
    const align = fragment.length>42 && equals.length>=3 && independentTerms.length===1;
    const tex=align
      ? '\\begin{aligned}'+formatTex(equals[0])+' &= '+equals.slice(1).map(formatTex).join(' \\\\ &= ')+'\\end{aligned}'
      : formatTex(significant);
    output.push({source:text.slice(from,startOffset)});
    const wideTuple = fragment.length>=27 && significant.filter(token=>token===',').length>=4;
    output.push({source:fragment,tex,display:align||wideTuple||tex.includes('\\begin{bmatrix}')||fragment.length>64});
    from=endOffset;
    start=end-1;
  }
  if (from<text.length) output.push({source:text.slice(from)});
  return output;
}

const formattedMathCache = new Map();

function latexMarkup(tex, fallback, display = false) {
  if (typeof katex === 'undefined') return mathEscape(fallback);
  const content = katex.renderToString(tex,{displayMode:display,throwOnError:true,strict:'ignore',trust:false});
  return display ? '<span class="math-scroll">'+content+'</span>' : '<span class="math-inline">'+content+'</span>';
}

function renderMathText(value) {
  const text=String(value??'');
  if (formattedMathCache.has(text)) return formattedMathCache.get(text);
  const html=mathChunks(text).map(part=>{
    if (!part.tex) return mathEscape(part.source);
    try { return latexMarkup(part.tex,part.source,part.display); }
    catch { return mathEscape(part.source); }
  }).join('');
  formattedMathCache.set(text,html);
  return html;
}
