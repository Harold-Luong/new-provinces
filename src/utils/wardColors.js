// Each five-digit ward code gets a stable, distinct RGB color. One channel is
// always 248 for brightness; the other two stay below 248, so the three color
// groups cannot overlap. The permutation spreads nearby codes across hues.
export function getWardColor(wardCode) {
    if (typeof wardCode !== "string" || !/^\d{5}$/.test(wardCode)) return null;
    const value = (Number(wardCode) * 7919) % 120000;
    const group = Math.floor(value / 40000);
    const offset = value % 40000;
    const channels = [48 + Math.floor(offset / 200), 48 + offset % 200];
    channels.splice(group, 0, 248);
    return `#${channels.map(channel => channel.toString(16).padStart(2, "0")).join("")}`;
}
