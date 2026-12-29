const ICON_URI = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='64'%20height='64'%20viewBox='0%200%2064%2064'%3E%3Cdefs%3E%3ClinearGradient%20id='bg'%20x1='0'%20y1='0'%20x2='64'%20y2='64'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20offset='0'%20stop-color='%23191f36'/%3E%3Cstop%20offset='1'%20stop-color='%230d101c'/%3E%3C/linearGradient%3E%3CradialGradient%20id='gl'%20cx='0.5'%20cy='0.46'%20r='0.48'%3E%3Cstop%20offset='0'%20stop-color='%234285f4'%20stop-opacity='0.28'/%3E%3Cstop%20offset='0.55'%20stop-color='%239b72cb'%20stop-opacity='0.1'/%3E%3Cstop%20offset='1'%20stop-color='%230d101c'%20stop-opacity='0'/%3E%3C/radialGradient%3E%3ClinearGradient%20id='gr'%20x1='14'%20y1='48'%20x2='52'%20y2='20'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20offset='0'%20stop-color='%234285f4'/%3E%3Cstop%20offset='0.52'%20stop-color='%239b72cb'/%3E%3Cstop%20offset='1'%20stop-color='%23d96570'/%3E%3C/linearGradient%3E%3ClinearGradient%20id='sp'%20x1='20'%20y1='20'%20x2='44'%20y2='44'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20offset='0'%20stop-color='%237db4ff'/%3E%3Cstop%20offset='0.52'%20stop-color='%23b78cff'/%3E%3Cstop%20offset='1'%20stop-color='%23f28b82'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20x='2'%20y='2'%20width='60'%20height='60'%20rx='16'%20fill='url(%23bg)'/%3E%3Ccircle%20cx='32'%20cy='30'%20r='24'%20fill='url(%23gl)'/%3E%3Crect%20x='2.75'%20y='2.75'%20width='58.5'%20height='58.5'%20rx='15.25'%20fill='none'%20stroke='%23ffffff'%20stroke-opacity='0.12'%20stroke-width='1.5'/%3E%3Cpath%20d='M17.15%2046.85A21%2021%200%201%201%2046.85%2046.85'%20fill='none'%20stroke='%23ffffff'%20stroke-opacity='0.14'%20stroke-width='4.5'%20stroke-linecap='round'/%3E%3Cpath%20d='M17.15%2046.85A21%2021%200%201%201%2051.4%2023.96'%20fill='none'%20stroke='url(%23gr)'%20stroke-width='4.5'%20stroke-linecap='round'/%3E%3Ccircle%20cx='51.4'%20cy='23.96'%20r='2.8'%20fill='%23ffffff'/%3E%3Cpath%20d='M32%2019.5C32%2028%2036%2032%2044.5%2032C36%2032%2032%2036%2032%2044.5C32%2036%2028%2032%2019.5%2032C28%2032%2032%2028%2032%2019.5Z'%20fill='url(%23sp)'/%3E%3C/svg%3E";

export function buildHeader(version) {
    return [
        '// ==UserScript==',
        '// @name         Gemini Inline Usage Tracker (MagicXin)',
        '// @name:zh-CN   Gemini 网页端用量监测与额度显示 (MagicXin)',
        '// @namespace    usage-tracker-of-gemini-magicxin',
        `// @version      ${version}`,
        '// @description  Native-styled inline usage & quota tracker beneath Gemini input (/app) and ChatGPT-style ring indicator beside input in conversations, plus automatic New Chat model & thinking level memory.',
        '// @description:zh-CN 首页输入框下方原生风格额度追踪条 + 对话页输入框右侧 ChatGPT 风格环形进度展示，精准多账号隔离、5 小时/周限额与消耗节奏预测，并支持新对话自动记住模型与思考等级（Thinking Level）。',
        '// @homepageURL  https://github.com/Magic-Xin/gemini-inline-usage-tracker',
        '// @supportURL   https://github.com/Magic-Xin/gemini-inline-usage-tracker/issues',
        '// @author       MagicXin',
        `// @icon         ${ICON_URI}`,
        '// @match        https://gemini.google.com/*',
        '// @grant        none',
        '// @run-at       document-idle',
        '// @noframes',
        '// @license      GPL-3.0',
        '// @downloadURL  https://raw.githubusercontent.com/Magic-Xin/gemini-inline-usage-tracker/main/gemini-usage-tracker.user.js',
        '// @updateURL    https://raw.githubusercontent.com/Magic-Xin/gemini-inline-usage-tracker/main/gemini-usage-tracker.user.js',
        '// ==/UserScript==',
    ].join('\n');
}
