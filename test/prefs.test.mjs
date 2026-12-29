import test from 'node:test';
import assert from 'node:assert/strict';
import {
    extractLevelFromLabel,
    isConversationPath,
    isNewChatPath,
    isThinkingLevelGroup,
    matchModelOption,
    matchThinkingOption,
    normalizeThinkingLevel,
} from '../src/prefs.js';

test('route classification distinguishes home/new-chat from conversation pages', () => {
    // Home / New chat -> strip mode
    assert.equal(isConversationPath('/app'), false);
    assert.equal(isConversationPath('/app/'), false);
    assert.equal(isConversationPath('/u/0/app'), false);
    assert.equal(isConversationPath('/u/2/app/'), false);
    assert.equal(isConversationPath('/gem/abc123'), false);
    assert.equal(isConversationPath('/u/1/gem/abc123/'), false);

    assert.equal(isNewChatPath('/'), true);
    assert.equal(isNewChatPath('/app'), true);
    assert.equal(isNewChatPath('/app/'), true);
    assert.equal(isNewChatPath('/u/0/app'), true);
    assert.equal(isNewChatPath('/gem/abc123'), true);

    // Specific conversation -> ring mode
    assert.equal(isConversationPath('/app/9f8e7d6c5b4a'), true);
    assert.equal(isConversationPath('/u/0/app/9f8e7d6c5b4a'), true);
    assert.equal(isConversationPath('/u/1/app/conv-123'), true);
    assert.equal(isConversationPath('/gem/my-gem/chat-456'), true);
    assert.equal(isConversationPath('/u/0/gem/my-gem/chat-456'), true);

    assert.equal(isNewChatPath('/app/9f8e7d6c5b4a'), false);
    assert.equal(isNewChatPath('/gem/my-gem/chat-456'), false);
    assert.equal(isNewChatPath('/usage'), false);
});

test('thinking level normalization and compound label extraction handle EN and ZH', () => {
    assert.equal(normalizeThinkingLevel('Low'), 'low');
    assert.equal(normalizeThinkingLevel('Medium'), 'medium');
    assert.equal(normalizeThinkingLevel('High'), 'high');
    assert.equal(normalizeThinkingLevel('Extra High'), 'xhigh');
    assert.equal(normalizeThinkingLevel('Minimal'), 'minimal');
    assert.equal(normalizeThinkingLevel('低'), 'low');
    assert.equal(normalizeThinkingLevel('中等'), 'medium');
    assert.equal(normalizeThinkingLevel('高'), 'high');
    assert.equal(normalizeThinkingLevel('极高'), 'xhigh');
    assert.equal(normalizeThinkingLevel('Pro'), null);
    assert.equal(normalizeThinkingLevel('Thinking'), null);

    assert.equal(extractLevelFromLabel('Thinking level: Low'), 'low');
    assert.equal(extractLevelFromLabel('Thinking: High'), 'high');
    assert.equal(extractLevelFromLabel('思考等级：高'), 'high');
    assert.equal(extractLevelFromLabel('Pro (Medium)'), 'medium');
    assert.equal(extractLevelFromLabel('Low (Default)'), 'low');
    assert.equal(extractLevelFromLabel('High · Best for complex tasks'), 'high');
    assert.equal(extractLevelFromLabel('低（默认）'), 'low');
    assert.equal(extractLevelFromLabel('高级设置'), null);
    assert.equal(extractLevelFromLabel('Deep Research'), null);
});

test('isThinkingLevelGroup distinguishes thinking levels from model lists', () => {
    assert.equal(isThinkingLevelGroup(['Low', 'Medium', 'High']), true);
    assert.equal(isThinkingLevelGroup(['Minimal', 'Low', 'Medium', 'High']), true);
    assert.equal(isThinkingLevelGroup(['低', '中', '高']), true);
    assert.equal(isThinkingLevelGroup(['Low (Fast)', 'High (Deep)']), true);

    // Model picker lists must NOT be misclassified as thinking level groups
    assert.equal(isThinkingLevelGroup(['Fast', 'Thinking', 'Pro']), false);
    assert.equal(isThinkingLevelGroup(['自动', '快速', '思考', 'Pro']), false);
    assert.equal(isThinkingLevelGroup(['Gemini 3 Flash', 'Gemini 3 Pro']), false);
});

test('matchModelOption and matchThinkingOption score accurately', () => {
    const savedPro = { label: 'Pro', norm: 'pro' };
    assert.ok(matchModelOption('Pro', 'Pro Advanced math and code', savedPro) >= 95);
    assert.ok(matchModelOption('Pro (High)', 'Pro (High)', savedPro) >= 95);
    assert.equal(matchModelOption('Fast', 'Fast Answers quickly', savedPro), 0);

    const savedHigh = { key: 'high', label: 'High' };
    assert.ok(matchThinkingOption('High', 'High Deep reasoning', savedHigh) >= 95);
    assert.ok(matchThinkingOption('高', '高 深度思考', savedHigh) >= 90);
    assert.equal(matchThinkingOption('Low', 'Low Fast answers', savedHigh), 0);
});
