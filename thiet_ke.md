# Kiểm tra repo trước khi giao việc

Bài SX3 được thiết kế, viết và chạy thử với sự hỗ trợ của AI.

## Cách chạy

```text
node truoc_khi_giao.js <thư mục>
node truoc_khi_giao.js
```

Lệnh thứ hai kiểm tra thư mục hiện tại. Đặt đường dẫn trong dấu ngoặc kép nếu tên thư mục có khoảng trắng. Mã thoát `0` cho phép giao việc. Mã `1` đi kèm lý do cần xử lý.

## Điều kiện và lý do

1. Chạy `git status --short` trong thư mục cần kiểm tra. Nếu lệnh lỗi, dừng và in thông báo của Git nếu có. Kết quả cũng được dùng ở bước kiểm tra repo sạch.
2. Dùng `git log -1 --format=%H` để kiểm tra commit hiện tại. Commit tạo mốc để đối chiếu thay đổi sau khi giao việc.
3. Liệt kê các dòng `!!` từ `git status --short --ignored --untracked-files=normal`. In tên tệp hoặc tên thư mục mà Git bỏ qua để người giao việc biết dữ liệu nào nằm ngoài Git. Các mục này chỉ tạo cảnh báo. Với thư mục bị bỏ qua nguyên thư mục, một dòng ghi tên thư mục là đủ.
4. Dừng nếu thiếu commit hoặc `git status --short` có nội dung. Lệnh hiển thị cả thay đổi đã đưa vào staging, thay đổi trong working tree và tệp chưa được theo dõi.
5. Chạy `npm test` khi repo đã qua các kiểm tra trên. Yêu cầu mã thoát `0`, ít nhất một test đạt và số test lỗi bằng `0`. Đọc các dòng tổng kết `tests`, `pass`, `fail` của `node --test` ở định dạng TAP hoặc `spec`. Nếu không đọc được các số này hoặc tất cả test đều bị bỏ qua, dừng và in kết quả `npm test` để người dùng đối chiếu.
6. Chạy lại `git status --short` sau khi test đạt. Nếu bộ test để lại thay đổi mà Git hiển thị, dừng và in các mục đó. Nếu repo vẫn sạch, in số test đạt, tổng số test và số test lỗi.

Script chỉ đọc trạng thái và lịch sử Git. `GIT_OPTIONAL_LOCKS=0` ngăn `git status` ghi lại index để cập nhật bộ nhớ đệm. `npm test` chạy tại thư mục được kiểm tra và thực thi lệnh của chính dự án. Để repo giữ nguyên trong suốt lượt kiểm tra, bộ test của dự án cần tránh ghi vào đó. Nếu test đã tạo tệp, script giữ tệp lại để người dùng tự kiểm tra.

## Các lượt tự thử

Đã chạy bằng Node v22.18.0, npm 10.9.3 và Git 2.47.1 trên Windows. Các lượt chạy dùng một repo tạm có `package.json` với lệnh `node --test`, một tệp test mẫu và `.gitignore` chứa `cache/` và `local.txt`.

| Tình huống | Mã thoát | Kết quả thực tế |
| --- | --- | --- |
| Truyền thư mục bên ngoài Git | `1` | Báo không kiểm được trạng thái repo Git. |
| Đã `git init`, chưa commit | `1` | Báo không tìm thấy commit hiện tại. |
| Repo sạch có một test đạt, đường dẫn có khoảng trắng | `0` | In `1/1 test đạt, 0 test lỗi`. Mã băm của `.git/index` trước và sau giống nhau, `git status --short` vẫn trống. |
| Đứng trong repo sạch, bỏ đối số, thêm `cache/` và `local.txt` | `0` | In tên cả hai mục Git bỏ qua và cho phép giao việc. |
| Thêm `ghi_chu.txt` chưa được theo dõi | `1` | Hiện `?? ghi_chu.txt`. |
| Sửa tệp test đã theo dõi, chưa đưa vào staging | `1` | Hiện ` M phep_cong.test.js`. |
| Đưa tệp test đã sửa vào staging, chưa commit | `1` | Hiện `M  phep_cong.test.js`. |
| Commit bộ test có một test lỗi | `1` | Báo `npm test` chạy không thành công và in `# fail 1`. |
| Commit repo đã xóa tệp test | `1` | `npm test` chạy xong với `# tests 0`. Script báo chưa xác nhận được test đạt. |
| Commit bộ test có một test bị bỏ qua | `1` | Thấy `# tests 1`, `# pass 0` và `# skipped 1`. |
| Commit cấu hình chạy test với `--test-reporter=spec` | `0` | Đọc được tổng kết và in `1/1 test đạt, 0 test lỗi`. |
| Test đạt và tạo `test_output.txt` | `1` | Báo repo không còn sạch sau `npm test` và hiện `?? test_output.txt`. |
