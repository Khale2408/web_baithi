# 📖 HƯỚNG DẪN CHI TIẾT 10 CHỨC NĂNG - LTK SHOP

---

## 1️⃣ ĐĂNG KÝ TÀI KHOẢN MỚI

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/AccountController.cs`
- **View**: `SV22T1020634.LTK/Views/Account/Register.cshtml`
- **Service**: `SV22T1020634.LTK/Services/AccountService.cs`

### 🔧 Cách hoạt động

#### Bước 1: User truy cập trang đăng ký
```
URL: http://localhost:5294/Account/Register
Method: GET
```

#### Bước 2: Hiển thị form đăng ký
```csharp
[HttpGet]
public IActionResult Register()
{
    return View();
}
```

#### Bước 3: User điền thông tin và submit
**Form bao gồm**:
- Username (Tên đăng nhập)
- Email
- Full Name (Họ tên)
- Password (Mật khẩu)
- Confirm Password (Xác nhận mật khẩu)

#### Bước 4: Xử lý đăng ký
```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> Register(UserAccount model, string password, string confirmPassword)
{
    // 1. Validate dữ liệu
    if (string.IsNullOrWhiteSpace(model?.UserName))
        ModelState.AddModelError("UserName", "Tên đăng nhập là bắt buộc.");
    
    if (password.Length < 6)
        ModelState.AddModelError("", "Mật khẩu phải có ít nhất 6 kí tự.");
    
    if (password != confirmPassword)
        ModelState.AddModelError("", "Mật khẩu xác nhận không khớp.");
    
    // 2. Kiểm tra username đã tồn tại chưa
    var existing = AccountService.GetUser(model?.UserName);
    if (existing != null)
        ModelState.AddModelError("UserName", "Tên đăng nhập đã tồn tại.");
    
    // 3. Nếu có lỗi, hiển thị lại form
    if (!ModelState.IsValid)
        return View(model);
    
    // 4. Tạo tài khoản mới
    await AccountService.RegisterAsync(model, password);
    
    // 5. Chuyển đến trang đăng nhập
    TempData["Success"] = "Đăng ký thành công. Vui lòng đăng nhập.";
    return RedirectToAction("Login");
}
```

### 📊 Luồng xử lý
```
User → /Account/Register (GET)
  ↓
Hiển thị form đăng ký
  ↓
User điền thông tin → Submit
  ↓
POST /Account/Register
  ↓
Validate: Username, Email, Password
  ↓
Kiểm tra username đã tồn tại?
  - Có → Báo lỗi
  - Không → Tiếp tục
  ↓
Hash password
  ↓
Lưu vào database
  ↓
Redirect → /Account/Login
```

### ✅ Validation Rules
- Username: Bắt buộc, chưa tồn tại
- Email: Bắt buộc, định dạng email
- Password: Tối thiểu 6 ký tự
- Confirm Password: Phải khớp với Password

---

## 2️⃣ ĐĂNG NHẬP VÀO HỆ THỐNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/AccountController.cs`
- **View**: `SV22T1020634.LTK/Views/Account/Login.cshtml`

### 🔧 Cách hoạt động

#### Bước 1: Hiển thị form đăng nhập
```csharp
[HttpGet]
public IActionResult Login()
{
    return View();
}
```

#### Bước 2: Xử lý đăng nhập
```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> Login(string username, string password, bool rememberMe)
{
    // 1. Validate user credentials
    var user = await AccountService.ValidateUserAsync(username, password);
    
    if (user != null)
    {
        // 2. Tạo Claims (thông tin user)
        var claims = new[] { 
            new Claim(ClaimTypes.Name, user.UserName),
            new Claim(ClaimTypes.NameIdentifier, user.UserId ?? "")
        };
        
        // 3. Tạo Identity
        var identity = new ClaimsIdentity(claims, 
            CookieAuthenticationDefaults.AuthenticationScheme);
        
        // 4. Tạo Principal
        var principal = new ClaimsPrincipal(identity);
        
        // 5. Sign In (tạo cookie authentication)
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme, 
            principal);
        
        // 6. Redirect về trang chủ
        TempData["Success"] = "Đăng nhập thành công.";
        return RedirectToAction("Index", "Home");
    }
    
    // Sai username hoặc password
    ModelState.AddModelError("", "Tên đăng nhập hoặc Mật khẩu không đúng.");
    return View();
}
```

### 🔐 Cách AccountService.ValidateUserAsync hoạt động
```csharp
public static async Task<UserAccount> ValidateUserAsync(string username, string password)
{
    // 1. Lấy user từ database
    var user = GetUser(username);
    if (user == null) return null;
    
    // 2. Verify password hash
    bool isValid = PasswordHasher.Verify(password, user.Password);
    
    // 3. Trả về user nếu đúng, null nếu sai
    return isValid ? user : null;
}
```

### 📊 Luồng xử lý
```
User → /Account/Login (GET)
  ↓
Hiển thị form login
  ↓
User nhập username & password → Submit
  ↓
POST /Account/Login
  ↓
Lấy user từ database
  ↓
User tồn tại?
  - Không → Báo lỗi "Sai username/password"
  - Có → Tiếp tục
  ↓
Verify password hash
  ↓
Password đúng?
  - Không → Báo lỗi
  - Có → Tiếp tục
  ↓
Tạo Claims (Name, ID)
  ↓
Tạo Cookie Authentication
  ↓
Lưu cookie vào browser
  ↓
Redirect → /Home/Index
```

### 🍪 Cookie Authentication
```
Cookie Name: .AspNetCore.Cookies
Cookie Value: Encrypted data chứa Claims
Expires: Session hoặc 7 ngày (nếu Remember Me)
```



---

## 3️⃣ QUẢN LÝ THÔNG TIN CÁ NHÂN VÀ MẬT KHẨU

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/AccountController.cs`
- **Views**: 
  - `Views/Account/Profile.cshtml` (Thông tin cá nhân)
  - `Views/Account/ChangePassword.cshtml` (Đổi mật khẩu)

### 🔧 A. Xem/Sửa Thông Tin Cá Nhân

#### Bước 1: Xem thông tin
```csharp
[Authorize]  // Phải đăng nhập
[HttpGet]
public IActionResult Profile()
{
    // Lấy username từ Claims
    var username = User.Identity?.Name;
    
    // Lấy thông tin user từ database
    var user = AccountService.GetUser(username);
    
    return View(user);
}
```

#### Bước 2: Cập nhật thông tin
```csharp
[Authorize]
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Profile(UserAccount model)
{
    // 1. Lấy username hiện tại (không cho phép thay đổi)
    var currentUser = User.Identity?.Name;
    model.UserName = currentUser;
    
    // 2. Validate
    if (string.IsNullOrWhiteSpace(model.Email))
        ModelState.AddModelError("Email", "Email là bắt buộc.");
    
    if (!ModelState.IsValid)
        return View(model);
    
    // 3. Cập nhật vào database
    AccountService.UpdateUser(model);
    
    TempData["Success"] = "Cập nhật thông tin thành công.";
    return View(model);
}
```

### 🔧 B. Đổi Mật Khẩu

```csharp
[Authorize]
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult ChangePassword(string oldPassword, string newPassword, string confirmPassword)
{
    var username = User.Identity?.Name;
    
    // 1. Validate mật khẩu mới
    if (newPassword.Length < 6)
    {
        ModelState.AddModelError("", "Mật khẩu mới phải có ít nhất 6 kí tự.");
        return View();
    }
    
    // 2. Kiểm tra confirm password
    if (newPassword != confirmPassword)
    {
        ModelState.AddModelError("", "Xác nhận mật khẩu không khớp.");
        return View();
    }
    
    // 3. Validate mật khẩu cũ
    if (AccountService.ValidatePassword(username, oldPassword))
    {
        // 4. Đổi mật khẩu
        AccountService.ChangePassword(username, newPassword);
        
        TempData["Success"] = "Đổi mật khẩu thành công.";
        return RedirectToAction("Profile");
    }
    
    ModelState.AddModelError("", "Mật khẩu cũ không đúng.");
    return View();
}
```

### 📊 Luồng đổi mật khẩu
```
User → /Account/ChangePassword
  ↓
Nhập: Old Password, New Password, Confirm Password
  ↓
Submit
  ↓
Validate New Password (>= 6 ký tự)
  ↓
Kiểm tra Confirm Password khớp?
  ↓
Verify Old Password
  ↓
Old Password đúng?
  - Không → Báo lỗi
  - Có → Tiếp tục
  ↓
Hash New Password
  ↓
Update vào database
  ↓
Success → Redirect Profile
```

---

## 4️⃣ XEM, TÌM KIẾM DANH MỤC MẶT HÀNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/ProductsController.cs`
- **View**: `SV22T1020634.LTK/Views/Products/Index.cshtml`
- **Partial**: `Views/Shared/_ProductGrid.cshtml`

### 🔧 Cách hoạt động

#### A. Xem danh sách sản phẩm
```csharp
public IActionResult Index(int categoryId = 0, string searchValue = "", 
                          decimal minPrice = 0, decimal maxPrice = 0, 
                          int page = 1, int pageSize = 10)
{
    // 1. Tạo input search
    var input = new ProductSearchInput
    {
        SearchValue = searchValue,
        Page = page,
        PageSize = pageSize,
        CategoryID = categoryId,
        MinPrice = minPrice,
        MaxPrice = maxPrice
    };
    
    // 2. Lấy danh sách sản phẩm từ database
    var model = CatalogDataService.ListProducts(input);
    
    // 3. Load categories cho filter dropdown
    var cats = CatalogDataService.ListCategories(
        new PaginationSearchInput { Page = 1, PageSize = 1000 });
    ViewBag.Categories = cats.DataItems;
    
    // 4. Pass filter values về view
    ViewBag.FilterCategoryId = categoryId;
    ViewBag.FilterMinPrice = minPrice;
    ViewBag.FilterMaxPrice = maxPrice;
    ViewBag.FilterSearchValue = searchValue;
    
    return View(model);
}
```

#### B. Tìm kiếm AJAX
```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Search(ProductSearchInput input)
{
    // Lấy kết quả search
    var result = CatalogDataService.ListProducts(input);
    
    // Trả về partial view (chỉ product grid)
    return PartialView("_ProductGrid", result);
}
```

### 🎯 ProductSearchInput Model
```csharp
public class ProductSearchInput : PaginationSearchInput
{
    public int CategoryID { get; set; }      // Lọc theo danh mục
    public decimal MinPrice { get; set; }    // Giá tối thiểu
    public decimal MaxPrice { get; set; }    // Giá tối đa
    public string SearchValue { get; set; }  // Từ khóa tìm kiếm
    public int Page { get; set; }            // Trang hiện tại
    public int PageSize { get; set; }        // Số sản phẩm/trang
}
```

### 🔍 Form tìm kiếm (HTML)
```html
<form id="formSearch" method="post" asp-action="Search">
    @Html.AntiForgeryToken()
    
    <!-- Tìm kiếm theo tên -->
    <input type="text" name="SearchValue" 
           placeholder="Nhập tên sản phẩm..." />
    
    <!-- Lọc theo danh mục -->
    <select name="CategoryID">
        <option value="0">-- Tất cả danh mục --</option>
        <option value="1">Điện tử</option>
        <option value="2">Thời trang</option>
        <option value="3">Gia dụng</option>
    </select>
    
    <!-- Lọc theo giá -->
    <input type="number" name="MinPrice" placeholder="Giá từ" />
    <input type="number" name="MaxPrice" placeholder="Giá đến" />
    
    <button type="button" onclick="doSearch()">Tìm kiếm</button>
</form>

<div id="productTableContainer">
    <!-- Kết quả sẽ hiển thị ở đây -->
</div>
```

### 💻 JavaScript xử lý search
```javascript
async function doSearch(page = 1) {
    const form = document.getElementById('formSearch');
    const formData = new FormData(form);
    formData.append('Page', page);
    
    // Gửi AJAX request
    const response = await fetch('/Products/Search', {
        method: 'POST',
        body: formData
    });
    
    if (response.ok) {
        const html = await response.text();
        // Update product grid
        document.getElementById('productTableContainer').innerHTML = html;
    }
}

// Debounce search khi user gõ
let searchTimeout;
document.querySelector('input[name="SearchValue"]')
    .addEventListener('keyup', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => doSearch(), 400);
    });
```

### 📊 Luồng tìm kiếm
```
User → /Products/Index
  ↓
Hiển thị form search + danh sách sản phẩm
  ↓
User nhập từ khóa "iPhone"
  ↓
Sau 400ms không gõ → Tự động search
  ↓
AJAX POST /Products/Search
  ↓
Server query database:
  SELECT * FROM Products 
  WHERE ProductName LIKE '%iPhone%'
  ↓
Trả về HTML (partial view)
  ↓
JavaScript update #productTableContainer
  ↓
Hiển thị kết quả
```

### 🎨 Các tính năng search
1. **Tìm theo tên**: Nhập từ khóa → Tự động search sau 400ms
2. **Lọc theo danh mục**: Chọn category → Click "Tìm kiếm"
3. **Lọc theo giá**: Nhập min/max price → Click "Tìm kiếm"
4. **Kết hợp filters**: Có thể dùng nhiều filter cùng lúc
5. **Pagination**: Click số trang → Load trang mới qua AJAX
6. **Sort**: Sắp xếp theo tên, giá (tăng/giảm dần)



---

## 5️⃣ XEM THÔNG TIN CHI TIẾT MẶT HÀNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/ProductsController.cs`
- **View**: `SV22T1020634.LTK/Views/Products/Details.cshtml`

### 🔧 Cách hoạt động

```csharp
public IActionResult Details(int id)
{
    // 1. Lấy thông tin sản phẩm
    var product = CatalogDataService.GetProduct(id);
    if (product == null) return NotFound();
    
    // 2. Lấy danh sách ảnh sản phẩm
    var photos = CatalogDataService.ListProductPhotos(id);
    
    // 3. Lấy danh sách thuộc tính (attributes)
    var attrs = CatalogDataService.ListAttributes(id);
    
    // 4. Lấy tên danh mục
    var catName = CatalogDataService.GetCategoryName(product.CategoryID);
    
    // 5. Lấy tên nhà cung cấp
    var supName = CatalogDataService.GetSupplierName(product.SupplierID);
    
    // 6. Tạo ViewModel
    var vm = new ProductDetailsViewModel
    {
        Product = product,
        Photos = photos ?? new List<ProductPhoto>(),
        Attributes = attrs ?? new List<ProductAttribute>(),
        CategoryName = catName,
        SupplierName = supName
    };
    
    return View(vm);
}
```

### 📦 ProductDetailsViewModel
```csharp
public class ProductDetailsViewModel
{
    public Product Product { get; set; }
    public List<ProductPhoto> Photos { get; set; }
    public List<ProductAttribute> Attributes { get; set; }
    public string CategoryName { get; set; }
    public string SupplierName { get; set; }
}
```

### 🎨 Thông tin hiển thị
1. **Thông tin cơ bản**:
   - Tên sản phẩm
   - Giá bán
   - Đơn vị tính
   - Danh mục
   - Nhà cung cấp
   
2. **Hình ảnh**:
   - Ảnh chính (lớn)
   - Ảnh phụ (thumbnails)
   - Click thumbnail → Đổi ảnh chính
   
3. **Mô tả chi tiết**:
   - Mô tả sản phẩm
   - Thông số kỹ thuật
   
4. **Thuộc tính** (Attributes):
   - Màu sắc
   - Kích thước
   - Các thuộc tính khác
   
5. **Thao tác**:
   - Chọn số lượng
   - Nút "Thêm vào giỏ hàng"
   - Nút "Mua ngay"

### 📊 Luồng xem chi tiết
```
User click sản phẩm trong danh sách
  ↓
Redirect → /Products/Details/123
  ↓
Controller.Details(123)
  ↓
Query database:
  - Product info
  - Product photos
  - Product attributes
  - Category name
  - Supplier name
  ↓
Tạo ViewModel
  ↓
Render Details.cshtml
  ↓
Hiển thị đầy đủ thông tin
```

---

## 6️⃣ ĐƯA HÀNG VÀO GIỎ HÀNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/CartController.cs`
- **Session Helper**: `SV22T1020634.LTK/AppCodes/SessionExtensions.cs`
- **JavaScript**: `wwwroot/js/site.js`

### 🔧 Cách hoạt động

#### A. Thêm từ danh sách sản phẩm (AJAX)
```html
<!-- Button trong product card -->
<button class="btn btn-add-to-cart" 
        data-product-id="@product.ProductID">
    <i class="bi bi-cart-plus"></i> Thêm vào giỏ
</button>
```

```javascript
// JavaScript xử lý click
document.querySelector('.btn-add-to-cart').addEventListener('click', async function() {
    const productId = this.getAttribute('data-product-id');
    
    // Hiển thị loading
    this.disabled = true;
    this.innerHTML = '<span class="spinner"></span> Đang thêm...';
    
    // Gửi AJAX request
    const formData = new FormData();
    formData.append('productId', productId);
    formData.append('qty', 1);
    formData.append('__RequestVerificationToken', getToken());
    
    const response = await fetch('/Cart/Add', {
        method: 'POST',
        body: formData
    });
    
    if (response.ok) {
        // Update cart badge
        updateCartBadge();
        
        // Show success toast
        showToast('success', 'Đã thêm vào giỏ hàng!');
        
        // Visual feedback
        this.innerHTML = '<i class="bi bi-check2"></i> Đã thêm';
        setTimeout(() => {
            this.innerHTML = '<i class="bi bi-cart-plus"></i> Thêm vào giỏ';
            this.disabled = false;
        }, 1500);
    }
});
```

#### B. Controller xử lý Add
```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Add(int productId, int qty = 1)
{
    // 1. Lấy thông tin sản phẩm
    var product = CatalogDataService.GetProduct(productId);
    if (product == null)
        return NotFound("Sản phẩm không tồn tại");
    
    // 2. Lấy giỏ hàng hiện tại từ Session
    var cart = HttpContext.Session.GetCart();
    
    // 3. Kiểm tra sản phẩm đã có trong giỏ chưa
    var existingItem = cart.FirstOrDefault(x => x.ProductID == productId);
    
    if (existingItem != null)
    {
        // Đã có → Tăng số lượng
        existingItem.Quantity += qty;
    }
    else
    {
        // Chưa có → Thêm mới
        cart.Add(new CartItem
        {
            ProductID = product.ProductID,
            ProductName = product.ProductName,
            Price = product.Price,
            Photo = product.Photo,
            Quantity = qty
        });
    }
    
    // 4. Lưu giỏ hàng vào Session
    HttpContext.Session.SetCart(cart);
    
    // 5. Trả về success
    return Ok(new { success = true, message = "Đã thêm vào giỏ" });
}
```

### 🛒 CartItem Model
```csharp
public class CartItem
{
    public int ProductID { get; set; }
    public string ProductName { get; set; }
    public decimal Price { get; set; }
    public string Photo { get; set; }
    public int Quantity { get; set; }
    
    // Tính tổng tiền
    public decimal TotalPrice => Price * Quantity;
}
```

### 📊 Luồng thêm vào giỏ
```
User click "Thêm vào giỏ"
  ↓
JavaScript: Show loading spinner
  ↓
AJAX POST /Cart/Add
  ↓
Server: Get product from DB
  ↓
Server: Get cart from Session
  ↓
Sản phẩm đã có trong giỏ?
  - Có → Tăng quantity
  - Không → Thêm mới vào cart
  ↓
Server: Save cart to Session
  ↓
Server: Return success
  ↓
JavaScript: Update cart badge (số lượng)
  ↓
JavaScript: Show toast "Đã thêm vào giỏ!"
  ↓
JavaScript: Show "Đã thêm" feedback
```

### 💾 Session Storage
```json
Session["CART"] = [
  {
    "ProductID": 1,
    "ProductName": "iPhone 15 Pro",
    "Price": 29990000,
    "Photo": "iphone15.jpg",
    "Quantity": 2
  },
  {
    "ProductID": 5,
    "ProductName": "Samsung Galaxy S24",
    "Price": 22990000,
    "Photo": "samsung-s24.jpg",
    "Quantity": 1
  }
]
```

---

## 7️⃣ QUẢN LÝ GIỎ HÀNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/CartController.cs`
- **View**: `SV22T1020634.LTK/Views/Cart/Index.cshtml`
- **Partial**: `Views/Cart/_CartTable.cshtml`

### 🔧 Các chức năng

#### A. Xem giỏ hàng
```csharp
public IActionResult Index()
{
    // Lấy giỏ hàng từ Session
    var cart = HttpContext.Session.GetCart();
    
    // Tính tổng
    ViewBag.TotalAmount = cart.Sum(x => x.TotalPrice);
    ViewBag.TotalItems = cart.Sum(x => x.Quantity);
    
    return View(cart);
}
```

#### B. Cập nhật số lượng
```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Update(int productId, int quantity)
{
    // 1. Validate số lượng
    if (quantity < 1)
        return BadRequest("Số lượng phải >= 1");
    
    // 2. Lấy giỏ hàng
    var cart = HttpContext.Session.GetCart();
    
    // 3. Tìm sản phẩm
    var item = cart.FirstOrDefault(x => x.ProductID == productId);
    if (item == null)
        return NotFound();
    
    // 4. Cập nhật số lượng
    item.Quantity = quantity;
    
    // 5. Lưu lại
    HttpContext.Session.SetCart(cart);
    
    // 6. Trả về cart table mới
    return PartialView("_CartTable", cart);
}
```

**HTML**:
```html
<input type="number" value="@item.Quantity" min="1"
       onchange="updateCart(@item.ProductID, this.value)" />
```

**JavaScript**:
```javascript
async function updateCart(productId, quantity) {
    const formData = new FormData();
    formData.append('productId', productId);
    formData.append('quantity', quantity);
    formData.append('__RequestVerificationToken', getToken());
    
    const response = await fetch('/Cart/Update', {
        method: 'POST',
        body: formData
    });
    
    if (response.ok) {
        const html = await response.text();
        document.getElementById('cartTable').innerHTML = html;
        showToast('success', 'Đã cập nhật giỏ hàng!');
    }
}
```

#### C. Xóa sản phẩm
```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Remove(int productId)
{
    // 1. Lấy giỏ hàng
    var cart = HttpContext.Session.GetCart();
    
    // 2. Xóa sản phẩm
    cart.RemoveAll(x => x.ProductID == productId);
    
    // 3. Lưu lại
    HttpContext.Session.SetCart(cart);
    
    // 4. Trả về cart table
    return PartialView("_CartTable", cart);
}
```

**HTML**:
```html
<button onclick="removeFromCart(@item.ProductID)" 
        class="btn btn-danger">
    <i class="bi bi-trash"></i> Xóa
</button>
```

#### D. Xóa toàn bộ giỏ hàng
```csharp
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Clear()
{
    // Xóa giỏ hàng
    HttpContext.Session.ClearCart();
    
    return RedirectToAction("Index");
}
```

### 📊 Giao diện giỏ hàng
```
┌─────────────────────────────────────────────────────┐
│  GIỎ HÀNG CỦA BẠN                                   │
├─────────────────────────────────────────────────────┤
│  Ảnh  │ Tên SP        │ Giá      │ SL  │ Tổng      │
├───────┼───────────────┼──────────┼─────┼───────────┤
│  📷   │ iPhone 15 Pro │ 29.99tr  │ [2] │ 59.98tr   │
│       │               │          │ [-][+] [Xóa]    │
├───────┼───────────────┼──────────┼─────┼───────────┤
│  📷   │ Samsung S24   │ 22.99tr  │ [1] │ 22.99tr   │
│       │               │          │ [-][+] [Xóa]    │
└─────────────────────────────────────────────────────┘
  Tổng cộng: 82.97 triệu đồng
  
  [Tiếp tục mua sắm]  [Xóa giỏ hàng]  [Thanh toán]
```



---

## 8️⃣ ĐẶT MUA HÀNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/CheckoutController.cs`
- **Views**: 
  - `Views/Checkout/Index.cshtml` (Form checkout)
  - `Views/Checkout/Success.cshtml` (Trang thành công)

### 🔧 Cách hoạt động

#### Bước 1: Hiển thị form checkout
```csharp
[Authorize]  // Phải đăng nhập
[HttpGet]
public IActionResult Index()
{
    // 1. Kiểm tra giỏ hàng
    var cart = HttpContext.Session.GetCart();
    if (cart.Count == 0)
    {
        TempData["Error"] = "Giỏ hàng trống!";
        return RedirectToAction("Index", "Cart");
    }
    
    // 2. Lấy thông tin user
    var user = AccountService.GetUser(User.Identity.Name);
    
    // 3. Load danh sách tỉnh/thành
    var provinces = DictionaryDataService.ListProvinces();
    ViewBag.Provinces = new SelectList(provinces.DataItems, 
                                       "ProvinceName", "ProvinceName");
    
    // 4. Tạo model với thông tin mặc định
    var model = new CheckoutViewModel
    {
        CustomerName = user.FullName,
        Email = user.Email,
        Phone = user.Phone,
        Cart = cart
    };
    
    return View(model);
}
```

#### Bước 2: Xử lý đặt hàng
```csharp
[Authorize]
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Process(CheckoutViewModel model)
{
    // 1. Validate form
    if (!ModelState.IsValid)
        return View("Index", model);
    
    // 2. Lấy giỏ hàng
    var cart = HttpContext.Session.GetCart();
    if (cart.Count == 0)
    {
        TempData["Error"] = "Giỏ hàng trống!";
        return RedirectToAction("Index", "Cart");
    }
    
    // 3. Lấy thông tin user
    var user = AccountService.GetUser(User.Identity.Name);
    int customerId = int.Parse(user.UserId);
    
    // 4. Tạo đơn hàng
    var order = new Order
    {
        CustomerID = customerId,
        OrderTime = DateTime.Now,
        DeliveryProvince = model.Province,
        DeliveryAddress = model.Address,
        Status = OrderStatusEnum.New  // Trạng thái: Mới
    };
    
    // 5. Lưu order vào database → Nhận OrderID
    int orderId = SalesDataService.CreateOrder(order);
    
    // 6. Tạo order details (chi tiết đơn hàng)
    foreach (var item in cart)
    {
        var detail = new OrderDetail
        {
            OrderID = orderId,
            ProductID = item.ProductID,
            Quantity = item.Quantity,
            SalePrice = item.Price
        };
        SalesDataService.AddOrderDetail(detail);
    }
    
    // 7. Xóa giỏ hàng
    HttpContext.Session.ClearCart();
    
    // 8. Redirect đến trang success
    TempData["Success"] = "Đặt hàng thành công!";
    return RedirectToAction("Success", new { id = orderId });
}
```

#### Bước 3: Hiển thị trang thành công
```csharp
[Authorize]
public IActionResult Success(int id)
{
    // Lấy thông tin đơn hàng
    var order = SalesDataService.GetOrder(id);
    if (order == null)
        return NotFound();
    
    // Lấy chi tiết đơn hàng
    var details = SalesDataService.ListOrderDetails(id);
    ViewBag.Details = details;
    
    return View(order);
}
```

### 📋 CheckoutViewModel
```csharp
public class CheckoutViewModel
{
    [Required(ErrorMessage = "Vui lòng nhập họ tên")]
    public string CustomerName { get; set; }
    
    [Required(ErrorMessage = "Vui lòng nhập email")]
    [EmailAddress(ErrorMessage = "Email không hợp lệ")]
    public string Email { get; set; }
    
    [Required(ErrorMessage = "Vui lòng nhập số điện thoại")]
    [Phone(ErrorMessage = "Số điện thoại không hợp lệ")]
    public string Phone { get; set; }
    
    [Required(ErrorMessage = "Vui lòng chọn tỉnh/thành")]
    public string Province { get; set; }
    
    [Required(ErrorMessage = "Vui lòng nhập địa chỉ")]
    public string Address { get; set; }
    
    public string Note { get; set; }  // Ghi chú (optional)
    
    public List<CartItem> Cart { get; set; }
}
```

### 📊 Luồng đặt hàng
```
User → /Cart/Index
  ↓
Click "Thanh toán"
  ↓
Kiểm tra đăng nhập?
  - Chưa → Redirect /Account/Login
  - Rồi → Tiếp tục
  ↓
GET /Checkout/Index
  ↓
Hiển thị form:
  - Thông tin người nhận
  - Địa chỉ giao hàng
  - Danh sách sản phẩm
  - Tổng tiền
  ↓
User điền thông tin → Submit
  ↓
POST /Checkout/Process
  ↓
Validate form
  ↓
Tạo Order:
  - CustomerID
  - OrderTime = Now
  - DeliveryAddress
  - Status = New
  ↓
Lưu Order → Get OrderID
  ↓
Tạo OrderDetails:
  For each item in cart:
    - OrderID
    - ProductID
    - Quantity
    - SalePrice
  ↓
Xóa giỏ hàng
  ↓
Redirect → /Checkout/Success/123
  ↓
Hiển thị:
  - Mã đơn hàng: #123
  - Thông báo thành công
  - Thông tin đơn hàng
  - Nút "Xem đơn hàng"
```

### 🎨 Form checkout
```html
<form method="post" asp-action="Process">
    @Html.AntiForgeryToken()
    
    <h3>Thông tin người nhận</h3>
    <div class="form-group">
        <label>Họ tên *</label>
        <input asp-for="CustomerName" class="form-control" />
        <span asp-validation-for="CustomerName" class="text-danger"></span>
    </div>
    
    <div class="form-group">
        <label>Email *</label>
        <input asp-for="Email" type="email" class="form-control" />
        <span asp-validation-for="Email" class="text-danger"></span>
    </div>
    
    <div class="form-group">
        <label>Số điện thoại *</label>
        <input asp-for="Phone" class="form-control" />
        <span asp-validation-for="Phone" class="text-danger"></span>
    </div>
    
    <h3>Địa chỉ giao hàng</h3>
    <div class="form-group">
        <label>Tỉnh/Thành phố *</label>
        <select asp-for="Province" class="form-control">
            <option value="">-- Chọn tỉnh/thành --</option>
            @foreach (var p in ViewBag.Provinces)
            {
                <option value="@p.Value">@p.Text</option>
            }
        </select>
        <span asp-validation-for="Province" class="text-danger"></span>
    </div>
    
    <div class="form-group">
        <label>Địa chỉ chi tiết *</label>
        <textarea asp-for="Address" class="form-control" rows="3"></textarea>
        <span asp-validation-for="Address" class="text-danger"></span>
    </div>
    
    <div class="form-group">
        <label>Ghi chú</label>
        <textarea asp-for="Note" class="form-control" rows="2"></textarea>
    </div>
    
    <h3>Đơn hàng của bạn</h3>
    <table class="table">
        <thead>
            <tr>
                <th>Sản phẩm</th>
                <th>Số lượng</th>
                <th>Đơn giá</th>
                <th>Thành tiền</th>
            </tr>
        </thead>
        <tbody>
            @foreach (var item in Model.Cart)
            {
                <tr>
                    <td>@item.ProductName</td>
                    <td>@item.Quantity</td>
                    <td>@item.Price.ToString("N0") đ</td>
                    <td>@item.TotalPrice.ToString("N0") đ</td>
                </tr>
            }
        </tbody>
        <tfoot>
            <tr>
                <th colspan="3">Tổng cộng:</th>
                <th>@Model.Cart.Sum(x => x.TotalPrice).ToString("N0") đ</th>
            </tr>
        </tfoot>
    </table>
    
    <button type="submit" class="btn btn-primary btn-lg">
        <i class="bi bi-check-circle"></i> Đặt hàng
    </button>
</form>
```

---

## 9️⃣ THEO DÕI TRẠNG THÁI ĐƠN HÀNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/OrdersController.cs`
- **View**: `SV22T1020634.LTK/Views/Orders/Details.cshtml`

### 🔧 Cách hoạt động

```csharp
[Authorize]
public async Task<IActionResult> Details(int id)
{
    // 1. Lấy thông tin đơn hàng
    var order = await SalesDataService.GetOrderAsync(id);
    if (order == null) return NotFound();
    
    // 2. Kiểm tra quyền xem (chỉ xem đơn hàng của mình)
    var user = AccountService.GetUser(User.Identity.Name);
    if (order.CustomerID.ToString() != user.UserId)
        return Forbid();
    
    // 3. Lấy chi tiết đơn hàng
    var details = await SalesDataService.ListOrderDetailsAsync(id);
    ViewBag.Details = details;
    
    // 4. Lấy thông tin nhân viên xử lý (nếu có)
    if (order.EmployeeID.HasValue && order.EmployeeID.Value > 0)
    {
        var employee = await HRDataService.GetEmployeeAsync(order.EmployeeID.Value);
        ViewBag.Employee = employee;
    }
    
    // 5. Lấy thông tin shipper (nếu có)
    if (order.ShipperID.HasValue && order.ShipperID.Value > 0)
    {
        var shipper = await PartnerDataService.GetShipperAsync(order.ShipperID.Value);
        ViewBag.Shipper = shipper;
    }
    
    return View(order);
}
```

### 📊 Các trạng thái đơn hàng

```csharp
public enum OrderStatusEnum
{
    New = 1,        // Mới đặt
    Accepted = 2,   // Đã xác nhận
    Shipping = 3,   // Đang giao hàng
    Finished = 4,   // Hoàn thành
    Cancelled = -1, // Đã hủy
    Rejected = -2   // Bị từ chối
}
```

### 🎨 Timeline hiển thị trạng thái

```html
<div class="timeline">
    <!-- Bước 1: Đặt hàng -->
    <div class="timeline-item @(status >= 1 ? "active" : "")">
        <div class="timeline-dot">
            <i class="bi bi-check"></i>
        </div>
        <div>
            <div class="timeline-text">Đặt hàng thành công</div>
            <div class="timeline-time">
                @Model.OrderTime.ToString("dd/MM/yyyy HH:mm")
            </div>
        </div>
    </div>
    
    <!-- Bước 2: Xác nhận -->
    <div class="timeline-item @(status >= 2 ? "active" : "")">
        <div class="timeline-dot">
            <i class="bi bi-check"></i>
        </div>
        <div>
            <div class="timeline-text">Đã xác nhận</div>
            <div class="timeline-time">
                @if (Model.AcceptTime.HasValue)
                {
                    @Model.AcceptTime.Value.ToString("dd/MM/yyyy HH:mm")
                }
                else
                {
                    <text>Đang chờ xác nhận</text>
                }
            </div>
        </div>
    </div>
    
    <!-- Bước 3: Đang giao -->
    <div class="timeline-item @(status >= 3 ? "active" : "")">
        <div class="timeline-dot">
            <i class="bi bi-check"></i>
        </div>
        <div>
            <div class="timeline-text">Đang vận chuyển</div>
            <div class="timeline-time">
                @if (Model.ShippedTime.HasValue)
                {
                    @Model.ShippedTime.Value.ToString("dd/MM/yyyy HH:mm")
                }
                else
                {
                    <text>Chưa giao</text>
                }
            </div>
        </div>
    </div>
    
    <!-- Bước 4: Hoàn thành -->
    <div class="timeline-item @(status >= 4 ? "active" : "")">
        <div class="timeline-dot">
            <i class="bi bi-check"></i>
        </div>
        <div>
            <div class="timeline-text">Giao hàng thành công</div>
            <div class="timeline-time">
                @if (Model.FinishedTime.HasValue)
                {
                    @Model.FinishedTime.Value.ToString("dd/MM/yyyy HH:mm")
                }
                else
                {
                    <text>Chưa hoàn tất</text>
                }
            </div>
        </div>
    </div>
</div>
```

### 📋 Thông tin hiển thị

1. **Thông tin đơn hàng**:
   - Mã đơn hàng: #123
   - Ngày đặt: 06/04/2026 10:30
   - Trạng thái: Đang giao hàng
   - Tổng tiền: 82,970,000 đ

2. **Địa chỉ giao hàng**:
   - Tỉnh/Thành: Hà Nội
   - Địa chỉ: 123 Đường ABC, Quận XYZ

3. **Nhân viên xử lý** (nếu có):
   - Tên: Nguyễn Văn A
   - Email: nva@ltkshop.com
   - Điện thoại: 0123456789
   - Thời gian xác nhận: 06/04/2026 11:00

4. **Người giao hàng** (nếu có):
   - Tên: Trần Văn B
   - Điện thoại: 0987654321

5. **Sản phẩm đã đặt**:
   - Danh sách sản phẩm với ảnh, tên, giá, số lượng
   - Tổng tiền

6. **Timeline trạng thái**:
   - Hiển thị các bước với thời gian thực tế
   - Bước đã hoàn thành: màu xanh
   - Bước chưa hoàn thành: màu xám

---

## 🔟 THEO DÕI LỊCH SỬ MUA HÀNG

### 📍 Vị trí Code
- **Controller**: `SV22T1020634.LTK/Controllers/OrdersController.cs`
- **View**: `SV22T1020634.LTK/Views/Orders/Index.cshtml`

### 🔧 Cách hoạt động

```csharp
[Authorize]
public IActionResult Index(int page = 1, int pageSize = 10)
{
    // 1. Tạo input search
    var input = new OrderSearchInput 
    { 
        Page = page, 
        PageSize = pageSize 
    };
    
    // 2. Lấy thông tin user hiện tại
    var user = AccountService.GetUser(User.Identity?.Name);
    if (user != null && int.TryParse(user.UserId, out var customerId))
    {
        // 3. Lọc theo CustomerID (chỉ xem đơn hàng của mình)
        input.CustomerID = customerId;
    }
    
    // 4. Lấy danh sách đơn hàng
    var model = SalesDataService.ListOrders(input);
    
    return View(model);
}
```

### 📋 Thông tin hiển thị

```html
<table class="table">
    <thead>
        <tr>
            <th>Mã ĐH</th>
            <th>Ngày đặt</th>
            <th>Tổng tiền</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
        </tr>
    </thead>
    <tbody>
        @foreach (var order in Model.DataItems)
        {
            <tr>
                <td>#@order.OrderID</td>
                <td>@order.OrderTime.ToString("dd/MM/yyyy")</td>
                <td>@order.TotalAmount?.ToString("N0") đ</td>
                <td>
                    @{
                        var statusClass = order.Status switch
                        {
                            OrderStatusEnum.New => "badge-primary",
                            OrderStatusEnum.Accepted => "badge-info",
                            OrderStatusEnum.Shipping => "badge-warning",
                            OrderStatusEnum.Finished => "badge-success",
                            OrderStatusEnum.Cancelled => "badge-secondary",
                            OrderStatusEnum.Rejected => "badge-danger",
                            _ => "badge-secondary"
                        };
                        
                        var statusText = order.Status.GetDescription();
                    }
                    <span class="badge @statusClass">@statusText</span>
                </td>
                <td>
                    <a asp-action="Details" asp-route-id="@order.OrderID" 
                       class="btn btn-sm btn-primary">
                        <i class="bi bi-eye"></i> Xem chi tiết
                    </a>
                </td>
            </tr>
        }
    </tbody>
</table>

<!-- Pagination -->
<nav>
    <ul class="pagination">
        @for (int i = 1; i <= Model.PageCount; i++)
        {
            <li class="page-item @(i == Model.Page ? "active" : "")">
                <a class="page-link" asp-route-page="@i">@i</a>
            </li>
        }
    </ul>
</nav>
```

### 🎨 Giao diện danh sách đơn hàng

```
┌──────────────────────────────────────────────────────────────┐
│  LỊCH SỬ MUA HÀNG                                            │
├──────────────────────────────────────────────────────────────┤
│  Mã ĐH  │ Ngày đặt   │ Tổng tiền  │ Trạng thái  │ Thao tác  │
├─────────┼────────────┼────────────┼─────────────┼───────────┤
│  #123   │ 06/04/2026 │ 82.97tr    │ [Đang giao] │ [Xem]     │
│  #122   │ 05/04/2026 │ 45.50tr    │ [Hoàn thành]│ [Xem]     │
│  #121   │ 03/04/2026 │ 120.00tr   │ [Hoàn thành]│ [Xem]     │
└──────────────────────────────────────────────────────────────┘
  « 1 2 3 4 5 »
```

### 🔍 Tính năng bổ sung

1. **Lọc theo trạng thái**:
   - Tất cả
   - Đang xử lý
   - Đang giao
   - Hoàn thành
   - Đã hủy

2. **Tìm kiếm theo mã đơn hàng**

3. **Sắp xếp**:
   - Mới nhất
   - Cũ nhất
   - Giá cao → thấp
   - Giá thấp → cao

4. **Pagination**: 10 đơn hàng/trang

---

## 📝 TÓM TẮT LUỒNG SỬ DỤNG HOÀN CHỈNH

```
1. Đăng ký tài khoản
   ↓
2. Đăng nhập
   ↓
3. Xem danh sách sản phẩm
   ↓
4. Tìm kiếm/Lọc sản phẩm
   ↓
5. Xem chi tiết sản phẩm
   ↓
6. Thêm vào giỏ hàng
   ↓
7. Quản lý giỏ hàng (thêm/sửa/xóa)
   ↓
8. Đặt hàng (checkout)
   ↓
9. Theo dõi trạng thái đơn hàng
   ↓
10. Xem lịch sử mua hàng
```

---

**Tài liệu này cung cấp hướng dẫn chi tiết về 10 chức năng chính của LTK Shop.**
**Mỗi chức năng đều có code, giải thích và ví dụ cụ thể.**

---
**Last Updated:** April 6, 2026
**Version:** 1.0.0
