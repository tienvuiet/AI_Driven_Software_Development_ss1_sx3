const { spawnSync } = require('child_process');
function run(command, dir) {
  const r = spawnSync(command, { cwd: dir, shell: true, encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function stop(message, output) {
  console.error(`Chưa được giao việc: ${message}`);
  if (output && output.trim()) {
    console.error(output.trimEnd());
  }
  return 1;
}

function readTestSummary(output) {
  const summary = /^(?:#|ℹ) tests (\d+)[ \t]*\r?\n(?:(?:#|ℹ) suites \d+[ \t]*\r?\n)?(?:#|ℹ) pass (\d+)[ \t]*\r?\n(?:#|ℹ) fail (\d+)[ \t]*\r?$/gm;
  let total = 0;
  let passed = 0;
  let failed = 0;
  for (const match of output.matchAll(summary)) {
    total += Number(match[1]);
    passed += Number(match[2]);
    failed += Number(match[3]);
  }
  return { total, passed, failed };
}

function main(dir) {
  process.env.GIT_OPTIONAL_LOCKS = '0';

  const status = run('git status --short', dir);
  if (status.code !== 0) {
    return stop('không kiểm được trạng thái repo Git.', status.out);
  }

  const commit = run('git log -1 --format=%H', dir);
  const ignored = run('git -c core.quotePath=false status --short --ignored --untracked-files=normal', dir);
  if (ignored.code !== 0) {
    console.warn('Cảnh báo: không lấy được danh sách mục Git bỏ qua.');
    if (ignored.out.trim()) {
      console.warn(ignored.out.trimEnd());
    }
  }
  for (const line of ignored.out.split(/\r?\n/)) {
    if (line.startsWith('!! ')) {
      console.warn(`Git bỏ qua: ${line.slice(3)}`);
    }
  }

  if (commit.code !== 0 || commit.out.trim() === '') {
    return stop('không tìm thấy commit hiện tại.', commit.out);
  }
  if (status.out.trim() !== '') {
    return stop('repo còn thay đổi cần xử lý trước khi giao.', status.out);
  }

  const tests = run('npm test', dir);
  if (tests.code !== 0) {
    return stop('npm test chạy không thành công.', tests.out);
  }

  const { total, passed, failed } = readTestSummary(tests.out);
  if (failed !== 0) {
    return stop('kết quả npm test có test lỗi.', tests.out);
  }
  if (total === 0 || passed === 0 || passed > total) {
    return stop('không xác nhận được ít nhất một test đã chạy và đạt.', tests.out);
  }

  const finalStatus = run('git status --short', dir);
  if (finalStatus.code !== 0 || finalStatus.out.trim() !== '') {
    return stop('repo không còn sạch sau khi chạy npm test.', finalStatus.out);
  }

  console.log(`Được giao việc. Repo sạch, ${passed}/${total} test đạt, ${failed} test lỗi.`);
  return 0;
}

if (require.main === module) {
  process.exitCode = main(process.argv[2] || process.cwd());
}
