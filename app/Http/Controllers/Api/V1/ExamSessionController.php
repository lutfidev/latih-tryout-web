<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ExamStatus;
use App\Enums\FinishReason;
use App\Exceptions\ExamSessionException;
use App\Http\Controllers\Controller;
use App\Http\Requests\AnswerRequest;
use App\Http\Resources\ExamQuestionResource;
use App\Http\Resources\ExamSessionResource;
use App\Http\Resources\ReviewItemResource;
use App\Models\ExamSession;
use App\Models\ExamSessionQuestion;
use App\Services\ExamSessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class ExamSessionController extends Controller
{
    public function __construct(private readonly ExamSessionService $service) {}

    /** Riwayat sesi milik peserta, terbaru dulu. Bisa difilter `status`. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'status' => ['sometimes', Rule::enum(ExamStatus::class)],
        ]);

        // Tutup dulu sesi yang lewat batas waktu, supaya filter status akurat.
        $request->user()->examSessions()
            ->where('status', ExamStatus::InProgress)
            ->where('deadline_at', '<=', now())
            ->get()
            ->each(fn (ExamSession $s) => $this->service->closeIfPastDeadline($s));

        $sessions = $request->user()->examSessions()
            ->when(isset($filters['status']), fn ($q) => $q->where('status', $filters['status']))
            ->latest('started_at')
            ->paginate(20)
            ->withQueryString();

        return ExamSessionResource::collection($sessions);
    }

    /** Mulai sesi baru, atau kembalikan sesi yang masih berjalan (200). */
    public function store(Request $request): JsonResponse
    {
        [$session, $created] = $this->service->start($request->user());

        return (new ExamSessionResource($session->load('questions')))
            ->response()
            ->setStatusCode($created ? 201 : 200);
    }

    public function show(Request $request, ExamSession $examSession): ExamSessionResource
    {
        $session = $this->authorizeAndRefresh($request, $examSession);

        return new ExamSessionResource($session->load('questions'));
    }

    public function question(Request $request, ExamSession $examSession, int $number): ExamQuestionResource
    {
        $session = $this->authorizeAndRefresh($request, $examSession);

        if (! $session->isInProgress()) {
            throw ExamSessionException::notInProgress($session);
        }

        return new ExamQuestionResource($this->service->findQuestion($session, $number));
    }

    public function answer(AnswerRequest $request, ExamSession $examSession, int $number): ExamQuestionResource
    {
        $this->authorizeOwner($request, $examSession);

        $item = $this->service->answer($examSession, $number, $request->answerLabel(), $request->doubtful());

        return new ExamQuestionResource($item->load('question.options'));
    }

    public function finish(Request $request, ExamSession $examSession): ExamSessionResource
    {
        $this->authorizeOwner($request, $examSession);

        $session = $this->service->closeIfPastDeadline($examSession);
        $session = $this->service->finish($session, FinishReason::Submitted);

        return new ExamSessionResource($session->load('questions'));
    }

    /** Ringkasan nilai per subtes. Hanya untuk sesi yang sudah selesai. */
    public function result(Request $request, ExamSession $examSession): JsonResponse
    {
        $session = $this->authorizeAndRefresh($request, $examSession);

        if (! $session->isFinished()) {
            throw ExamSessionException::notFinished();
        }

        return response()->json([
            'data' => [
                // Dengan `counts` (termasuk ragu-ragu) untuk ringkasan di layar Hasil.
                'session' => new ExamSessionResource($session->load('questions')),
                'result' => $session->result,
            ],
        ]);
    }

    /** Pembahasan soal, bisa difilter per subtes dan status. */
    public function review(Request $request, ExamSession $examSession): AnonymousResourceCollection
    {
        $session = $this->authorizeAndRefresh($request, $examSession);

        if (! $session->isFinished()) {
            throw ExamSessionException::notFinished();
        }

        $rules = $session->skdRules();

        $filters = $request->validate([
            'subtest' => ['sometimes', Rule::in($rules->subtestKeys())],
            'status' => ['sometimes', Rule::in(['correct', 'wrong', 'empty', 'answered', 'doubtful'])],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:'.$rules->totalQuestions()],
        ]);

        $keyed = array_values(array_filter($rules->subtestKeys(), fn ($k) => ! $rules->isWeighted($k)));
        $weighted = array_values(array_diff($rules->subtestKeys(), $keyed));

        $query = $session->questions()->with('question.options');

        if (isset($filters['subtest'])) {
            $query->where('subtest', $filters['subtest']);
        }

        match ($filters['status'] ?? null) {
            'empty' => $query->whereNull('selected_option_id'),
            'answered' => $query->whereNotNull('selected_option_id'),
            'doubtful' => $query->where('is_doubtful', true),
            'correct' => $query->whereIn('subtest', $keyed)->whereHas('selectedOption', fn ($q) => $q->where('is_correct', true)),
            'wrong' => $query->whereIn('subtest', $keyed)->whereHas('selectedOption', fn ($q) => $q->where('is_correct', false)),
            default => null,
        };

        $page = $query->paginate($filters['per_page'] ?? 20)->withQueryString();
        $page->getCollection()->each(fn (ExamSessionQuestion $q) => $q->setRelation('examSession', $session));

        return ReviewItemResource::collection($page)->additional([
            'meta' => ['weighted_subtests' => $weighted],
        ]);
    }

    private function authorizeOwner(Request $request, ExamSession $session): void
    {
        // 404, bukan 403, supaya keberadaan sesi orang lain tidak terungkap.
        abort_unless($session->user_id === $request->user()->id, 404);
    }

    private function authorizeAndRefresh(Request $request, ExamSession $session): ExamSession
    {
        $this->authorizeOwner($request, $session);

        return $this->service->closeIfPastDeadline($session);
    }
}
