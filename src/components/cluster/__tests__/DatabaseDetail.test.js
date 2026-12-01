import { backupText, quorumText } from '../DatabaseDetail';

const now = Date.UTC(2026, 10, 20, 12);
const ago = (hours) => new Date(now - hours * 3600000).toISOString();

describe('backupText', () => {
  it('describes fresh backups by age', () => {
    expect(backupText({ status: 'HEALTHY', lastSuccess: ago(0.2) }, now)).toBe('under 1h ago');
    expect(backupText({ status: 'HEALTHY', lastSuccess: ago(7) }, now)).toBe('7h ago');
    expect(backupText({ status: 'HEALTHY', lastSuccess: ago(120) }, now)).toBe('5d ago');
  });

  it('flags overdue backups and says when there is no monitoring signal', () => {
    expect(backupText({ status: 'OFFLINE', lastSuccess: ago(72) }, now)).toBe(
      'overdue, last 3d ago'
    );
    expect(backupText({ status: 'UNKNOWN', lastSuccess: null }, now)).toBe('not monitored');
  });
});

describe('quorumText', () => {
  const text = (reachable, sentinels = 3) => quorumText({ reachable, sentinels }).text;

  it('is absent for databases without sentinels', () => {
    expect(quorumText(null)).toBeNull();
    expect(quorumText(undefined)).toBeNull();
  });

  it('says whether a failover is possible, and whether a sentinel can still be lost', () => {
    expect(text(3)).toBe('3/3 · can fail over');
    expect(text(2)).toBe('2/3 · no spare');
    expect(text(1)).toBe('1/3 · no failover');
    expect(text(0)).toBe('0/3 · no failover');
  });

  it('colours each state, so none falls back to the default text colour', () => {
    const colors = [3, 2, 1, null].map((r) => quorumText({ reachable: r, sentinels: 3 }).color);
    colors.forEach((c) => expect(c).toMatch(/^#[0-9a-f]{6}$/));
    expect(new Set(colors).size).toBe(4);
  });

  it('fits on one line beside its label in the side panel', () => {
    // The healthy text wrapped at 29 characters; about 21 fit next to the label.
    [3, 2, 1, 0, null].forEach((r) =>
      expect(quorumText({ reachable: r, sentinels: 3 }).text.length).toBeLessThanOrEqual(20)
    );
  });

  it('does not report missing data as zero', () => {
    expect(text(null)).toBe('not known');
  });

  it('needs a real majority, not half', () => {
    expect(text(2, 4)).toBe('2/4 · no failover');
    expect(text(3, 5)).toBe('3/5 · no spare');
  });
});
