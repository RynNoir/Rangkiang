<?php

namespace App\Enums;

enum GenerationType: string
{
    case AssistantQuery = 'assistant_query';
    case EventPlan = 'event_plan';
    case Expression = 'expression';
}
