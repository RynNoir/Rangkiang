<?php

namespace App\Contracts;

use App\Exceptions\AiServiceException;

/** Batas antara Laravel dan AI service (PRD §8.5). */
interface AiService
{
    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     *
     * @throws AiServiceException
     */
    public function query(array $payload): array;

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     *
     * @throws AiServiceException
     */
    public function generateEvent(array $payload): array;

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     *
     * @throws AiServiceException
     */
    public function generateExpression(array $payload): array;
}
