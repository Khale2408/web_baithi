using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SV22T1020634.Models.Common;
using SV22T1020634.Models.Sales;
using SV22T1020634.BusinessLayers;
using System.Threading.Tasks;

namespace SV22T1020634.LTK.Controllers
{
    [Authorize]
    public class OrdersController : Controller
    {
        public IActionResult Index(int page = 1, int pageSize = 10)
        {
            var input = new OrderSearchInput { Page = page, PageSize = pageSize };

            // try to filter by current customer if available
            var ua = SV22T1020634.LTK.Services.AccountService.GetUser(User?.Identity?.Name);
            if (ua != null && int.TryParse(ua.UserId, out var cid))
            {
                input.CustomerID = cid;
            }

            var model = SalesDataService.ListOrders(input);
            return View(model);
        }

        public async Task<IActionResult> Details(int id)
        {
            var order = await SalesDataService.GetOrderAsync(id);
            if (order == null) return NotFound();
            
            var details = await SalesDataService.ListOrderDetailsAsync(id);
            ViewBag.Details = details;
            
            // Lấy thông tin nhân viên nếu có
            if (order.EmployeeID.HasValue && order.EmployeeID.Value > 0)
            {
                var employee = await HRDataService.GetEmployeeAsync(order.EmployeeID.Value);
                ViewBag.Employee = employee;
            }
            
            // Lấy thông tin shipper nếu có
            if (order.ShipperID.HasValue && order.ShipperID.Value > 0)
            {
                var shipper = await PartnerDataService.GetShipperAsync(order.ShipperID.Value);
                ViewBag.Shipper = shipper;
            }
            
            return View(order);
        }
    }
}
