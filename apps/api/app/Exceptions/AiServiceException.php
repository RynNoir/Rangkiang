<?php

namespace App\Exceptions;

use RuntimeException;
use Throwable;

class AiServiceException extends RuntimeException
{
    public function __construct(
        public readonly string $errorCode,
        string $message,
        public readonly int $status = 503,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public static function unavailable(?Throwable $previous = null): self
    {
        return new self('AI_SERVICE_UNAVAILABLE', 'Layanan AI sedang tidak tersedia. Silakan coba beberapa saat lagi.', 503, $previous);
    }

    public static function invalidResponse(): self
    {
        return new self('AI_SERVICE_INVALID_RESPONSE', 'Layanan AI mengembalikan hasil yang tidak sesuai format. Silakan coba lagi.');
    }

    public static function rateLimited(): self
    {
        return new self('RATE_LIMITED', 'Layanan AI sedang sibuk. Silakan coba beberapa saat lagi.', 429);
    }
}
