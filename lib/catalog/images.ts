// 시리즈 대표 이미지 (렌더+선, public/catalog/<시리즈>.png) — 대표 형상 1장, 직경·길이 비율은 실제와 다를 수 있다.
export const SERIES_IMAGE = (std: string) => `/catalog/${std.toLowerCase()}.png`;
