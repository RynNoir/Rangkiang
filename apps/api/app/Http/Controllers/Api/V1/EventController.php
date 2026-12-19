<?php

namespace App\Http\Controllers\Api\V1;

use App\Contracts\AiService;
use App\Enums\GenerationType;
use App\Http\Controllers\Controller;
use App\Http\Requests\GenerateEventRequest;
use App\Http\Requests\PageRequest;
use App\Http\Requests\StoreEventRequest;
use App\Http\Resources\EventResource;
use App\Services\EventPersister;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    private const RELATIONS = ['plan', 'rundowns', 'tasks', 'budgetItems'];

    public function generate(GenerateEventRequest $request, AiService $ai): JsonResponse
    {
        $input = $request->validated();
        $output = $ai->generateEvent($input);

        $generation = $request->user()->generations()->create([
            'type' => GenerationType::EventPlan, 'input' => $input, 'output' => $output,
        ]);

        // generation_id dipakai FE untuk menyimpan rencana lewat POST /events.
        return ApiResponse::success(['generation_id' => $generation->id] + $output);
    }

    public function store(StoreEventRequest $request, EventPersister $persister): JsonResponse
    {
        $generation = $request->user()->generations()
            ->where('type', GenerationType::EventPlan)
            ->findOrFail($request->integer('generation_id'));

        $event = $persister->save($request->user(), $generation);
        $status = $event->wasRecentlyCreated ? 201 : 200;

        return ApiResponse::success(new EventResource($event->load(self::RELATIONS)), $status);
    }

    public function index(PageRequest $request): JsonResponse
    {
        return ApiResponse::paginated(
            $request->user()->events()->latest('id')->paginate($request->integer('per_page', 15)),
            EventResource::class,
        );
    }

    public function show(Request $request, int $id): JsonResponse
    {
        return ApiResponse::success(new EventResource($request->user()->events()->with(self::RELATIONS)->findOrFail($id)));
    }
}
