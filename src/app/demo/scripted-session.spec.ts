import { answerDirectly, describe as describeResult, readWishes, scriptedSession } from './scripted-session';
import { RESULT } from '../testing';

describe('the scripted demo', () => {
  it.each([
    ['Under 32 million with the battery, at least 80 km', { maxPriceIdr: 32_000_000, minRangeKm: 80, battery: 'included' }],
    ['Sewa baterai, maksimal 18,5 juta', { maxPriceIdr: 18_500_000, battery: 'rental' }],
    ['Which one goes the furthest?', { sort: 'range' }],
    ['Which has the biggest battery?', { sort: 'battery' }],
    ['Hello', {}],
  ])('reads %s', (question, wishes) => expect(readWishes(question)).toEqual(wishes));

  it.each([
    ['What colours does it come in?', 'cannot say anything about shape'],
    ['Bentuk motornya seperti apa?', 'cannot say anything about shape'],
    ['What does kWh mean?', 'Battery size is given in kWh'],
    ['Is the range real?', 'Range is how far'],
    ['Hello', 'I can help with price'],
  ])('answers %s without a search', async (question, words) => {
    const { message } = await scriptedSession(0).chat({ messages: [{ role: 'user', content: question }] });
    expect(message.content).toContain(words);
    expect(message.toolCalls).toBeUndefined();
  });

  it('still searches a wish that also names a look, and says what it cannot judge', async () => {
    expect(answerDirectly('A sporty one under 32 million')).toBeNull();
    const { message } = await scriptedSession(0).chat({
      messages: [
        { role: 'user', content: 'A sporty one under 32 million' },
        { role: 'tool', toolCallId: 'x', name: 'find_bikes', content: JSON.stringify(RESULT) },
      ],
    });
    expect(message.content).toMatch(/^I only know figures.*Test Bike/);
  });

  it('searches first, then streams an answer from the result', async () => {
    const session = scriptedSession(0);
    const first = await session.chat({ messages: [{ role: 'user', content: 'under 32 million' }] });
    expect(first.message.toolCalls?.[0]?.arguments).toEqual({ maxPriceIdr: 32_000_000 });
    let streamed = '';
    await session.chat({
      messages: [{ role: 'tool', toolCallId: 'x', name: 'find_bikes', content: `<data>${JSON.stringify(RESULT)}</data>` }],
      onText: (piece) => (streamed += piece),
    });
    expect(streamed).toBe(describeResult(RESULT));
    expect(streamed).toContain('Test Bike');
  });

  it('answers a refused search in words', async () => {
    const content = 'Tool error: {"issues":[{"path":"maxPriceIdr"}]}';
    const { message } = await scriptedSession(0).chat({ messages: [{ role: 'tool', toolCallId: 'x', name: 'find_bikes', content }] });
    expect(message.content).toContain('The search refused that');
  });

  it('says so when nothing fits', () => {
    expect(describeResult({ ...RESULT, total: 0, bikes: [] })).toContain('Nothing in this small catalog fits');
  });
});
