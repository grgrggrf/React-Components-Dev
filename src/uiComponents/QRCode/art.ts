export function svgImage(source: string) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
}

export const brandIcons = {
  travel: svgImage(`<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">
      <rect width="56" height="56" rx="13" fill="#1962dc"/><path d="M0 13Q0 0 13 0H43Q56 0 56 13V29L44 24L28 20L13 31L0 29Z" fill="#338dfa"/>
      <circle cx="39" cy="15" r="6.5" fill="#ffda71"/><path d="M4 38L23 12L32 26L38 21L52 39Q38 31 23 37Q11 40 4 38Z" fill="#fff"/>
      <path d="M15 31L23 12L30 31L23 26Z" fill="#bdebff"/><path d="M6 44Q16 43 25 40Q37 36 50 41Q36 41 27 45Q17 49 6 44Z" fill="#6ef0ee"/>
    </svg>`),
  blocks: svgImage('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><rect width="60" height="60" rx="14" fill="#176ef0"/><g fill="white"><rect x="11" y="11" width="16" height="16" rx="4"/><rect x="33" y="11" width="16" height="16" rx="4" transform="rotate(15 41 19)"/><rect x="11" y="33" width="16" height="16" rx="4"/><rect x="33" y="33" width="16" height="16" rx="4"/></g></svg>'),
};

const palettes = {
  coast:["#5dbfef","#c7effb","#3ca4ce","#10619b","#3279a2","#103e69","#186695","#fcfcde"],
  sunset:["#6b74ca","#ffbd92","#e58a8c","#495986","#815b83","#292f5b","#ad4169","#ffedb0"],
  pine:["#91bdba","#f0ecd1","#5b9c90","#276368","#4c8c78","#123f47","#236c62","#fffacc"]
};
export type QRCover = keyof typeof palettes;

export function coastArt(name: QRCover, film = false) {
  const id = "qr";
  const [top,sky,water,deep,hill,rock,,sun]=palettes[name];
  const sx=film?337:268, sy=film?143:121;
  const streaks=Array.from({length:45},(_,n)=>{
    const x=(n*89+17)%733-25,y=193+(n*37)%135,w=7+n*23%53;
    return `<path d="M${x} ${y}h${w}" opacity="${.09+n%6*.028}"/>`;
  }).join("");
  const spark=Array.from({length:25},(_,i)=>`<path d="M${sx-12-i*.84+Math.sin(i*8)*17} ${191+i*3.1}h${9+(i*13)%39}" opacity="${.79-i*.023}"/>`).join("");
  const pines=Array.from({length:9},(_,i)=>`<path transform="translate(${504+20*i} ${151-i*6+5*Math.cos(i*3)}) scale(${1.1+.66*Math.cos(i*12)})" d="M0 0l-8 19h5l-10 16h9l-13 22h34L6 35h8L4 18h5Z"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 330" width="720" height="330" preserveAspectRatio="xMidYMid slice"><defs>
    <linearGradient id="${id}sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".84" stop-color="${sky}"/><stop offset="1" stop-color="${sun}"/></linearGradient>
    <linearGradient id="${id}sea" x2="0.15" y2="1"><stop stop-color="${water}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
    <linearGradient id="${id}shade" x2=".8" y2=".5"><stop stop-color="#101939" stop-opacity=".5"/><stop offset="1" stop-color="#10204a" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}low" x2="0" y2="1"><stop stop-color="#0f1631" stop-opacity="0"/><stop offset="1" stop-color="#0a1933" stop-opacity=".84"/></linearGradient>
  </defs>
  <path fill="url(#${id}sky)" d="M0 0H720V202H0Z"/>
  <circle cx="${sx}" cy="${sy}" r="65" fill="${sun}" opacity=".16"/><circle cx="${sx}" cy="${sy}" r="37" fill="${sun}"/>
  <g fill="#fff" opacity=".58"><path d="M0 30Q40 34 85 51Q138 41 163 66Q184 70 254 75L0 68Z"/><path d="M720 24Q635 14 595 61Q540 43 486 71L300 83L720 79Z"/><path d="M45 116Q75 108 133 108Q145 99 191 109L252 115Z"/></g>
  <path d="M0 86L38 111L65 109L116 140L149 132L216 158L267 166L343 187L370 174L455 156L518 127L554 135L648 96L697 102L720 93V206H0Z" fill="${hill}" opacity=".42"/>
  <path d="M0 120L36 122L91 155L118 154L158 175L223 187L296 194H0Z" fill="${hill}"/>
  <path d="M0 189H720V334H0Z" fill="url(#${id}sea)"/>
  <g stroke="#fff" stroke-width="1.6" stroke-linecap="round">${streaks}</g><g stroke="${sun}" stroke-width="2.2" stroke-linecap="round">${spark}</g>
  <g fill="none" stroke="${rock}" stroke-width="2.2" stroke-linecap="round"><path d="M332 74q7-3 11 2q4-8 12-9M360 89q5-3 8 1q2-5 9-6M305 57q7-1 11 4q4-6 9-6"/></g>
  <g transform="translate(430 78)">
    <path d="M-16 115L-9 29H9L15 113Z" fill="#fffcdf"/><path d="M-1 29H9L16 115H1Z" fill="#8394b5"/>
    <path d="M-11 50H11L12 68H-12Z" fill="#e4664e"/><path d="M-14 24H14V32H-14Z" fill="#263755"/>
    <path d="M-8 24V8H8V24" fill="#ffe39c" stroke="#344462" stroke-width="3"/>
    <path d="M-12 8L0 -1L12 8Z" fill="#d84538"/><path d="M0 0V-10M-1 90V80" stroke="#263755" stroke-width="3"/>
    <path d="M-7 16L-185 39L-164 58Z" fill="#fff6b3" opacity=".28"/>
    <path d="M12 90H47V115H12Z" fill="#fff8e6"/><path d="M8 90L27 73H40L53 90Z" fill="#de6148"/><path d="M22 96H30V106H22Z" fill="#254159"/>
  </g>
  <g fill="${rock}">${pines}<path d="M317 243L342 224L360 226L381 199L402 191L419 181L467 182L498 173L526 161L587 156L650 105L720 96V330H604L597 312L536 302L503 276L462 266L422 249Z"/></g>
  <path d="M355 232L407 198L467 185L440 205L419 206L409 225L387 219ZM448 226L466 196L504 180L491 212L479 208Z" fill="${hill}" opacity=".66"/>
  <path d="M0 264L18 248L53 256L71 273L116 280L149 304L219 330H0Z" fill="${rock}"/>
  <g transform="translate(${film?254:184} 213)"><path d="M0 0L-14 30H0ZM3 11V29H16Z" fill="#fff6e4"/><path d="M-18 32H17L10 37H-10Z" fill="${rock}"/></g>
  ${film?`<path fill="url(#${id}shade)" d="M0 0H720V330H0Z"/><path fill="url(#${id}low)" d="M0 223H720V330H0Z"/>`:""}</svg>`;
}
