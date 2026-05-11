using FluentValidation;
using VogueVeneerStore.Backend.Controllers.DTOs;

namespace VogueVeneerStore.Backend.Validators;

public class ChatProxyRequestValidator : AbstractValidator<ChatProxyRequest>
{
    public ChatProxyRequestValidator()
    {
        RuleFor(x => x.Model).NotEmpty();
        RuleFor(x => x.Messages).NotNull().Must(m => m.Count > 0).WithMessage("Messages are required");
        RuleForEach(x => x.Messages).SetValidator(new ChatMessageValidator());
    }
}

public class ChatMessageValidator : AbstractValidator<VogueVeneerStore.Backend.Controllers.DTOs.ChatMessage>
{
    public ChatMessageValidator()
    {
        RuleFor(x => x.Role).NotEmpty();
        RuleFor(x => x.Content).NotEmpty().MaximumLength(2000);
    }
}
