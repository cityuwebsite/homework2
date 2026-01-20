# 雜貨網站 Demo 說明（像 5 歲小朋友一樣）

嗨！這是一個「雜貨網店」的小小網站 Demo。
我幫你做了很多頁面，就像一間小商店有前台、會員區、還有老闆用的後台。

下面我用「一步一步」很簡單的方式告訴你：

## 1. 這個網站有什麼？

想像你開了一間小店：
- **前台商店**：可以看商品、加到購物車、去結帳。
- **會員區**：登入後可以看自己的訂單和購物車。
- **後台管理**：老闆看訂單、客戶、查詢訊息。

## 2. 我做了哪些檔案？

主要頁面（用瀏覽器打開就能看）：
- `index.html`：商品首頁
- `product.html`：商品詳情頁
- `cart.html`：購物車
- `checkout.html`：結帳頁（像 Stripe 一樣的風格）
- `login.html` / `register.html`：登入 / 註冊
- `portal.html`：會員 Portal
- `enquiry.html`：聯絡我們
- `admin/admin_login.html`：後台登入
- `admin/admin_dashboard.html`：後台儀表板

共用元件：
- `partials/nav.html`：上方導覽列（每頁都會自動載入）
- `partials/footer.html`：頁尾（每頁都會自動載入）

樣式（外觀）：
- `assets/css/style.css`：全站主樣式
- `assets/css/admin.css`：後台樣式

功能腳本（用 JS 做事情）：
- `assets/javascript/app.js`：載入 nav/footer、處理基本狀態
- `assets/javascript/csv_loader.js`：讀 CSV、整理商品資料
- `assets/javascript/cart.js`：購物車加減改、保存
- `assets/javascript/auth.js`：註冊/登入/登出
- `assets/javascript/orders.js`：建立訂單、查詢、更新
- `assets/javascript/ui.js`：渲染商品卡、結帳摘要、頁面互動
- `assets/javascript/enquiry.js`：聯絡表單送出
- `assets/javascript/admin.js`：後台儀表板、篩選、更新狀態

資料檔案：
- `assets/csv/grocery_demo_en.csv`：商品資料（你要放這個檔案）

## 3. 它怎麼運作？（像 5 歲小朋友）

1) **打開商店**
- 你開 `index.html`，就看到商品卡。

2) **看商品**
- 點「View」就去 `product.html` 看詳情。

3) **加到購物車**
- 有些商品有「不同尺寸/選項」，一定要選才可以加。

4) **結帳**
- 在 `checkout.html` 填 email，按 Pay 就會顯示成功。
- 這裡是「模擬付款」喔！

5) **會員**
- 在 `register.html` 註冊
- 在 `login.html` 登入
- 登入後進 `portal.html` 看訂單

6) **老闆後台**
- 去 `admin/admin_login.html`
- 用帳號：`admin` 密碼：`admin123`
- 進去看訂單、查詢訊息

## 4. 資料怎麼保存？

它會把資料存到你的瀏覽器裡（localStorage）：
- 使用者資料
- 購物車
- 訂單
- 聯絡訊息

所以你關掉再打開，資料還在（除非你清掉瀏覽器資料）。

## 5. 怎麼在本機運行？

### 方法 A：直接雙擊 HTML
- 直接打開 `index.html`。
- **有些瀏覽器會擋住讀 CSV**，這時商品可能不會顯示。

### 方法 B：用簡單本機伺服器（建議）
在這個資料夾開 PowerShell，輸入：

```
python -m http.server 8080
```

然後瀏覽器打開：

```
http://localhost:8080/index.html
```

這樣 CSV 會正常讀取。

## 6. 小提醒

- `assets/csv/grocery_demo_en.csv` 必須放好
- 付款是「假裝成功」，只是 Demo
- Admin 的 IP 會嘗試抓 `api.ipify.org`，離線就會顯示 unknown

---

如果你想我再講某個檔案更詳細，或想改樣式、改文字，跟我說就可以了！
