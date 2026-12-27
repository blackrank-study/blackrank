/* ゲームと、黒い画面のつなぎ目。「ホーム」「設定」を押したら、黒い画面へもどる */
window.LS = { s: { card: {} }, init() {}, save() {} };
BR.nav = BR.leaveLesson = BR.daily = () => {}; BR.hasSess = BR.hasRes = () => false;
BR.SCREENS.home = { html: () => "", bind: () => outGame() };
BR.SCREENS.about = { html: () => "", bind: () => outGame("set") };
