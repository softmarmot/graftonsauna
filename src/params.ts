import { defineParams } from '@sveltejs/kit/params';

// Optional language prefix: /uk/... (Ukrainian), /ru/... (Russian). English has none.
export const params = defineParams({
	lang: (param: string) => (param === 'uk' || param === 'ru' ? param : undefined),
});
