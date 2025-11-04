const { toggleKiosk } = require('../src/kiosk');

describe('kiosk toggle', () => {
  test('toggles state and persists', () => {
    let state = false;
    const win = {
      isKiosk: () => state,
      setKiosk: (v) => { state = v; }
    };
    const saves = [];
    const save = (obj) => saves.push(obj);

    const next1 = toggleKiosk(win, save);
    expect(next1).toBe(true);
    expect(state).toBe(true);
    expect(saves.pop()).toEqual({ kiosk: true });

    const next2 = toggleKiosk(win, save);
    expect(next2).toBe(false);
    expect(state).toBe(false);
    expect(saves.pop()).toEqual({ kiosk: false });
  });
});