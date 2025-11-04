describe('relaunchWithProfile', () => {
  test('sets env and relaunches with profile arg', () => {
    const calls = [];
    jest.doMock('electron', () => ({
      app: {
        relaunch: (opts) => calls.push(['relaunch', opts]),
        exit: (code) => calls.push(['exit', code])
      }
    }), { virtual: true });

    // Re-require after mock
    const { relaunchWithProfile: relaunch } = require('../src/profile');
    relaunch('storeZ');
    const relaunchCall = calls.find(c => c[0] === 'relaunch');
    expect(relaunchCall).toBeTruthy();
    expect(relaunchCall[1].args.some(a => a === '--profile=storeZ')).toBe(true);
    const exitCall = calls.find(c => c[0] === 'exit');
    expect(exitCall[1]).toBe(0);
  });
});