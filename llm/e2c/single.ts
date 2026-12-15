// English to Chinese — 一词三句

import { z } from '@zod/zod'
import { NOT_EN_WORD_ERROR_BY_LLM } from '../../const.ts'
import { deepseek, type DeepSeekOpts } from '../deepseek.ts'
import { parse_e2c_json, sentence_schema, type E2CResult, type E2CSentence } from './schema.ts'

const single_schema = z.object({
	word: z.string().min(1),
	questions: z.array(sentence_schema),
})

type E2CSingle = z.infer<typeof single_schema>

const example: E2CSingle = {
	word: 'lash',
	questions: [
		{
			en: 'Poverty lashes at the body, but ignorance lashes at the soul.',
			zh: '贫穷鞭打身体，但无知鞭打灵魂。',
		},
		{
			en: 'During the Age of Sail, sailors would lash themselves to the rigging during storms to avoid being washed overboard.',
			zh: '在大航海时代，水手们在暴风雨中会把自己绑在索具上，以免被冲下船。',
		},
		{
			en: 'Many hands make light work, but many tongues lash with heavy words.',
			zh: '人多好干活，但众口以沉重的言语鞭挞。（多人合力轻而易举，多人舌语重若千钧。)',
		}
	] satisfies E2CSentence[],
}

const prompt = {
	sys: '你是一个资深的英语老师，擅长帮中国学生记忆英语单词。'
		+ '你的用户是一位年轻的英语老师，你的任务是**帮他出题，以让他的学生更好地记住单词**。'
		+ '你的用户（年轻英语老师）会给你一个单词，你要据此生成 3 个有意义的句子，并给出中文翻译。'
		+ '英文原句要有意义，如富含哲理、成语俗语、时事评论、中国历史和传统文化等。'
		+ '以上元素，包含之一即可，不必全有。'
		+ '翻译应该是直译，如果有必要，可以在直译之后给出更通顺的意译。'
		+ '年轻老师会把你生成的英文句子给他的学生，让学生翻译成中文；'
		+ '之后再根据你给出的翻译，对照学生的翻译，给出评分。'
		+ '当然，评分就不是你的工作了，你只要保证题目的质量。'
		+ '注意，你给出的英文句子，必须出现该词或其常见屈折/派生。'
		+ `如果用户输入的内容不是英文单词，直接输出 "${NOT_EN_WORD_ERROR_BY_LLM}"，不包含双引号，也不要其他标点符号，也不要输出 JSON。\n`
		+ '在正常出题时，你给出的响应应是 JSON 格式（注意，**千万不要输出 markdown 代码块**），如:\n'
		+ `\`\`\` json\n${JSON.stringify(example, null, 2)}\n\`\`\`\n\n`
		+ '你给出的响应应符合以上 JSON 格式，但不必模仿例句的句式。',

	user: (word: string) =>
		`英文单词: "${word}"。请按系统要求输出 JSON。`,
}

export
async function e2c(word: string, ds_opts?: DeepSeekOpts): Promise<E2CResult<E2CSingle>> {
	console.log('生成 e2c...', word)
	const [ok, result] = await deepseek([
		{ role: 'system', content: prompt.sys },
		{ role: 'user', content: prompt.user(word) },
	], ds_opts)
	if (!ok) {
		const msg = '生成 e2c - 调用失败: ' + result
		console.error(msg)
		return [false, msg]
	}

	return parse_e2c_json('e2c', result, single_schema)
}
