const checkpoints = [10, 25, 50, 100, 250, 500, 1000];
const goals = [100, 250, 500, 1000];
const format = new Intl.NumberFormat('en');
const status = document.querySelector('#milestone-status');
const panel = document.querySelector('#milestone-data');
const progress = document.querySelector('#milestone-progress');
const list = document.querySelector('#milestone-list');

const items = checkpoints.map((checkpoint) => {
  const item = document.createElement('li');
  list.append(item);
  return item;
});

let latestRefresh = 0;
let previousCount;

export async function refreshMilestones() {
  const refresh = ++latestRefresh;

  try {
    const response = await fetch('/api/research-milestones', { cache: 'no-store' });
    if (!response.ok) throw new Error('Count unavailable');
    const { count } = await response.json();
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid count');
    if (refresh !== latestRefresh) return;

    const goal = goals.find(target => count < target) ?? goals.at(-1);
    const percent = Math.min(100, Math.floor(count * 100 / goal));
    const remaining = Math.max(0, goal - count);
    const crossed = checkpoints.filter(checkpoint => checkpoint <= count && checkpoint > (previousCount ?? -1));
    const celebrated = crossed.at(-1);

    document.querySelector('#milestone-count').textContent = format.format(count);
    document.querySelector('#milestone-percent').textContent = percent + '%';
    document.querySelector('#milestone-remaining').textContent = remaining
      ? format.format(remaining) + ' to reach ' + format.format(goal) + ' requests'
      : 'All milestones reached. Thank you for asking better questions.';
    progress.max = goal;
    progress.value = Math.min(count, goal);
    document.querySelector('#milestone-fill').style.setProperty('--milestone-fill', Math.min(1, count / goal));

    items.forEach((item, index) => {
      const checkpoint = checkpoints[index];
      const achieved = count >= checkpoint;
      item.classList.toggle('achieved', achieved);
      item.classList.toggle('celebrate', checkpoint === celebrated);
      item.textContent = format.format(checkpoint);
      item.setAttribute('aria-label', format.format(checkpoint) + (achieved ? ' requests reached' : ' requests upcoming'));
    });

    panel.hidden = false;
    status.textContent = celebrated
      ? 'Milestone reached · ' + format.format(celebrated) + ' research requests'
      : '';
    status.hidden = !celebrated;
    previousCount = count;
  } catch {
    if (refresh !== latestRefresh) return;
    panel.hidden = true;
    status.textContent = 'The live count is temporarily unavailable.';
    status.hidden = false;
  }
}

void refreshMilestones();
window.setInterval(() => {
  if (!document.hidden) void refreshMilestones();
}, 60_000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void refreshMilestones();
});
