using CineGenAI.Core.DTOs;
using CineGenAI.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CineGenAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _payments;

    public PaymentsController(IPaymentService payments) => _payments = payments;

    [HttpGet("plans")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPlans()
    {
        var plans = await _payments.GetPlansAsync();
        return Ok(plans);
    }

    [HttpPost("stripe/create-session")]
    public async Task<IActionResult> CreateStripeSession([FromBody] CreateCheckoutDto dto)
    {
        var session = await _payments.CreateStripeSessionAsync(User.GetUserId(), dto);
        return Ok(new { sessionUrl = session.Url, sessionId = session.Id });
    }

    [HttpPost("razorpay/create-order")]
    public async Task<IActionResult> CreateRazorpayOrder([FromBody] CreateCheckoutDto dto)
    {
        var order = await _payments.CreateRazorpayOrderAsync(User.GetUserId(), dto);
        return Ok(order);
    }

    [HttpPost("stripe/webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> StripeWebhook()
    {
        var payload   = await new StreamReader(Request.Body).ReadToEndAsync();
        var signature = Request.Headers["Stripe-Signature"].ToString();
        await _payments.HandleStripeWebhookAsync(payload, signature);
        return Ok();
    }

    [HttpPost("razorpay/webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> RazorpayWebhook()
    {
        var payload   = await new StreamReader(Request.Body).ReadToEndAsync();
        var signature = Request.Headers["X-Razorpay-Signature"].ToString();
        await _payments.HandleRazorpayWebhookAsync(payload, signature);
        return Ok();
    }

    [HttpGet("subscription")]
    public async Task<IActionResult> GetMySubscription()
    {
        var sub = await _payments.GetSubscriptionAsync(User.GetUserId());
        return Ok(sub);
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetPaymentHistory([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var history = await _payments.GetPaymentHistoryAsync(User.GetUserId(), page, pageSize);
        return Ok(history);
    }

    [HttpPost("subscription/cancel")]
    public async Task<IActionResult> CancelSubscription()
    {
        await _payments.CancelSubscriptionAsync(User.GetUserId());
        return Ok(new { message = "Subscription will end at the billing period." });
    }
}
