using System.Collections.Generic;
using SV22T1020634.Models.Common;
using SV22T1020634.Models.Sales;
using SV22T1020634.DataLayers.SQLServer.Sales;
using System.Threading.Tasks;

namespace SV22T1020634.BusinessLayers
{
    public static class SalesDataService
    {
        public static PagedResult<OrderViewInfo> ListOrders(PaginationSearchInput input)
        {
            var orderInput = new OrderSearchInput
            {
                Page = input?.Page ?? 1,
                PageSize = input?.PageSize ?? 10,
                SearchValue = input?.SearchValue ?? string.Empty
            };
            return ListOrders(orderInput);
        }

        public static PagedResult<OrderViewInfo> ListOrders(OrderSearchInput input)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.ListAsync(input);
            task.Wait();
            return task.Result;
        }

        public static string GetCustomerName(int? customerId)
        {
            if (!customerId.HasValue)
                return "Unknown Customer";

            var customer = CustomerService.GetCustomer(customerId.Value);
            return customer?.CustomerName ?? "Unknown Customer";
        }

        public static void AddOrder(Order order)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.AddAsync(order);
            task.Wait();
        }

        public static Order? GetOrder(int id)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.GetAsync(id);
            task.Wait();
            var orderView = task.Result;
            
            if (orderView == null)
                return null;

            // Convert OrderViewInfo to Order
            return new Order
            {
                OrderID = orderView.OrderID,
                CustomerID = orderView.CustomerID,
                OrderTime = orderView.OrderTime,
                DeliveryProvince = orderView.DeliveryProvince,
                DeliveryAddress = orderView.DeliveryAddress,
                EmployeeID = orderView.EmployeeID,
                AcceptTime = orderView.AcceptTime,
                ShipperID = orderView.ShipperID,
                ShippedTime = orderView.ShippedTime,
                FinishedTime = orderView.FinishedTime,
                Status = orderView.Status
            };
        }

        public static void UpdateOrder(Order order)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.UpdateAsync(order);
            task.Wait();
        }

        public static void DeleteOrder(int id)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.DeleteAsync(id);
            task.Wait();
        }

        public static List<OrderDetailViewInfo> ListOrderDetails(int orderId)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.ListDetailsAsync(orderId);
            task.Wait();
            return task.Result;
        }

        // New async implementations using repository
        public static async Task<int> AddOrderAsync(Order order, List<OrderDetail> details)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var orderId = await repo.AddAsync(order);
            if (details != null)
            {
                foreach (var d in details)
                {
                    d.OrderID = orderId;
                    await repo.AddDetailAsync(d);
                }
            }
            return orderId;
        }

        public static async Task<OrderViewInfo?> GetOrderAsync(int id)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            return await repo.GetAsync(id);
        }

        public static async Task<List<OrderDetailViewInfo>> ListOrderDetailsAsync(int orderId)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            return await repo.ListDetailsAsync(orderId);
        }

        public static Order GetLatestOrder()
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.GetLatestAsync();
            task.Wait();
            return task.Result ?? new Order();
        }

        public static void AddOrderDetail(OrderDetail detail)
        {
            var repo = new OrderRepository(Configuration.ConnectionString);
            var task = repo.AddDetailAsync(detail);
            task.Wait();
        }
    }
}