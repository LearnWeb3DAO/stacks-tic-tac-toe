;; The Game ID to use for the next game
(define-data-var latest-game-id uint u0)

(define-map games 
    uint ;; Key (Game ID)
    { ;; Value (Game Tuple)
        player-one: principal,
        player-two: (optional principal),
        is-player-one-turn: bool,

        bet-amount: uint,
        board: (list 9 uint),
        
        winner: (optional principal)
    }
)


(define-private (validate-move (board (list 9 uint)) (move-index uint) (move uint))
    (let (
        ;; Validate that the move is being played within range of the board
        (index-in-range (and (>= move-index u0) (< move-index u9)))

        ;; Validate that the move is either an X or an O
        (x-or-o (or (is-eq move u1) (is-eq move u2)))

        ;; Validate that the cell the move is being played on is currently empty
        (empty-spot (is-eq (unwrap! (element-at? board move-index) false) u0))
    )

    ;; All three conditions must be true for the move to be valid
    (and (is-eq index-in-range true) (is-eq x-or-o true) empty-spot)
))


(define-constant THIS_CONTRACT (as-contract tx-sender)) ;; The address of this contract itself
(define-constant ERR_MIN_BET_AMOUNT u100) ;; Error thrown when a player tries to create a game with a bet amount less than the minimum (0.0001 STX)
(define-constant ERR_INVALID_MOVE u101) ;; Error thrown when a move is invalid, i.e. not within range of the board or not an X or an O
(define-constant ERR_GAME_NOT_FOUND u102) ;; Error thrown when a game cannot be found given a Game ID, i.e. invalid Game ID
(define-constant ERR_GAME_CANNOT_BE_JOINED u103) ;; Error thrown when a game cannot be joined, usually because it already has two players
(define-constant ERR_NOT_YOUR_TURN u104) ;; Error thrown when a player tries to make a move when it is not their turn

;; Elo Rating System Summary:
;; This block keeps track of each player's skill rating. Every new player starts at 1200 points.
;; After each completed game the winner gains rating and the loser loses rating based on the expected outcome of the match.
;; The expected outcome uses bucketed rating differences to approximate the classic Elo probability curve while keeping the math integer-only.
;; Ratings are stored in the `ratings` map and exposed through `get-rating` so the frontend can display them.
(define-constant ELO_DEFAULT u1200)
(define-constant ELO_K u32)
(define-constant ELO_SCALE u1000)
(define-constant ELO_TABLE (list u500 u640 u760 u850 u910 u947 u969 u983 u990))

(define-map ratings principal uint)

(define-private (elo-expected-high (diff uint))
    ;; Split the rating difference into buckets of 100 points.
    (let ((bucket (/ diff u100))
         ;; Clamp the bucket index to the size of the lookup table (8 is the max index).
         (idx (if (> bucket u8) u8 bucket)))
        ;; Fetch the expected score for the higher rated player, defaulting to 0.5 if the bucket is missing.
        (default-to u500 (element-at? ELO_TABLE idx))
    )
)

(define-private (update-elo (p1 principal) (p2 principal) (winner principal))
    ;; Calculate the updated ratings for both players based on the match outcome.
    (let (
        ;; Load current rating for player one (default 1200).
        (r1 (default-to ELO_DEFAULT (map-get? ratings p1)))
        ;; Load current rating for player two (default 1200).
        (r2 (default-to ELO_DEFAULT (map-get? ratings p2)))
        ;; Absolute rating difference to lookup expected score bucket.
        (diff (if (>= r1 r2) (- r1 r2) (- r2 r1)))
        ;; Expected score for higher rated player scaled by 1000.
        (ehigh (elo-expected-high diff))
        ;; Expected score for player one (flip if player two is higher rated).
        (e1 (if (>= r1 r2) ehigh (- ELO_SCALE ehigh)))
        ;; Expected score for player two is the complement of player one.
        (e2 (- ELO_SCALE e1))
        ;; Rating gain for player one if they win: K * (1 - expected).
        (inc1 (/ (* ELO_K (- ELO_SCALE e1)) ELO_SCALE))
        ;; Rating loss for player one if they lose: K * expected.
        (dec1 (/ (* ELO_K e1) ELO_SCALE))
        ;; Rating gain for player two if they win.
        (inc2 (/ (* ELO_K (- ELO_SCALE e2)) ELO_SCALE))
        ;; Rating loss for player two if they lose.
        (dec2 (/ (* ELO_K e2) ELO_SCALE))
        ;; Apply winner/loser adjustments and guard against underflow.
        (new1 (if (is-eq p1 winner) (+ r1 inc1) (if (> r1 dec1) (- r1 dec1) u0)))
        ;; Same adjustment for player two.
        (new2 (if (is-eq p2 winner) (+ r2 inc2) (if (> r2 dec2) (- r2 dec2) u0)))
      )
      (begin
        ;; Persist updated rating for player one.
        (map-set ratings p1 new1)
        ;; Persist updated rating for player two.
        (map-set ratings p2 new2)
        ;; Return true to signal success.
        true
      )
    )
)


(define-public (create-game (bet-amount uint) (move-index uint) (move uint))
    (let (
        ;; Get the Game ID to use for creation of this new game
        (game-id (var-get latest-game-id))
        ;; The initial starting board for the game with all cells empty
        (starting-board (list u0 u0 u0 u0 u0 u0 u0 u0 u0))
        ;; Updated board with the starting move played by the game creator (X)
        (game-board (unwrap! (replace-at? starting-board move-index move) (err ERR_INVALID_MOVE)))
        ;; Create the game data tuple (player one address, bet amount, game board, and mark next turn to be player two's turn)
        (game-data {
            player-one: contract-caller,
            player-two: none,
            is-player-one-turn: false,
            bet-amount: bet-amount,
            board: game-board,
            winner: none
        })
    )

    ;; Ensure that user has put up a bet amount greater than the minimum
    (asserts! (> bet-amount u0) (err ERR_MIN_BET_AMOUNT))
    ;; Ensure that the move being played is an `X`, not an `O`
    (asserts! (is-eq move u1) (err ERR_INVALID_MOVE))
    ;; Ensure that the move meets validity requirements
    (asserts! (validate-move starting-board move-index move) (err ERR_INVALID_MOVE))

    ;; Transfer the bet amount STX from user to this contract
    (try! (stx-transfer? bet-amount contract-caller THIS_CONTRACT))
    ;; Update the games map with the new game data
    (map-set games game-id game-data)
    ;; Increment the Game ID counter
    (var-set latest-game-id (+ game-id u1))

    ;; Log the creation of the new game
    (print { action: "create-game", data: game-data})
    ;; Return the Game ID of the new game
    (ok game-id)
))


(define-public (join-game (game-id uint) (move-index uint) (move uint))
    (let (
        ;; Load the game data for the game being joined, throw an error if Game ID is invalid
        (original-game-data (unwrap! (map-get? games game-id) (err ERR_GAME_NOT_FOUND)))
        ;; Get the original board from the game data
        (original-board (get board original-game-data))

        ;; Update the game board by placing the player's move at the specified index
        (game-board (unwrap! (replace-at? original-board move-index move) (err ERR_INVALID_MOVE)))
        ;; Update the copy of the game data with the updated board and marking the next turn to be player two's turn
        (game-data (merge original-game-data {
            board: game-board,
            player-two: (some contract-caller),
            is-player-one-turn: true
        }))
    )

    ;; Ensure that the game being joined is able to be joined
    ;; i.e. player-two is currently empty
    (asserts! (is-none (get player-two original-game-data)) (err ERR_GAME_CANNOT_BE_JOINED)) 
    ;; Ensure that the move being played is an `O`, not an `X`
    (asserts! (is-eq move u2) (err ERR_INVALID_MOVE))
    ;; Ensure that the move meets validity requirements
    (asserts! (validate-move original-board move-index move) (err ERR_INVALID_MOVE))

    ;; Transfer the bet amount STX from user to this contract
    (try! (stx-transfer? (get bet-amount original-game-data) contract-caller THIS_CONTRACT))
    ;; Update the games map with the new game data
    (map-set games game-id game-data)

    ;; Log the joining of the game
    (print { action: "join-game", data: game-data})
    ;; Return the Game ID of the game
    (ok game-id)
))


;; Given a board and three cells to look at on the board
;; Return true if all three are not empty and are the same value (all X or all O)
;; Return false if any of the three is empty or a different value
(define-private (is-line (board (list 9 uint)) (a uint) (b uint) (c uint)) 
    (let (
        ;; Value of cell at index a
        (a-val (unwrap! (element-at? board a) false))
        ;; Value of cell at index b
        (b-val (unwrap! (element-at? board b) false))
        ;; Value of cell at index c
        (c-val (unwrap! (element-at? board c) false))
    )

    ;; a-val must equal b-val and must also equal c-val while not being empty (non-zero)
    (and (is-eq a-val b-val) (is-eq a-val c-val) (not (is-eq a-val u0)))
))


;; Given a board, return true if any possible three-in-a-row line has been completed
(define-private (has-won (board (list 9 uint))) 
    (or
        (is-line board u0 u1 u2) ;; Row 1
        (is-line board u3 u4 u5) ;; Row 2
        (is-line board u6 u7 u8) ;; Row 3
        (is-line board u0 u3 u6) ;; Column 1
        (is-line board u1 u4 u7) ;; Column 2
        (is-line board u2 u5 u8) ;; Column 3
        (is-line board u0 u4 u8) ;; Left to Right Diagonal
        (is-line board u2 u4 u6) ;; Right to Left Diagonal
    )
)


(define-public (play (game-id uint) (move-index uint) (move uint))
    (let (
        ;; Load the game data for the game being joined, throw an error if Game ID is invalid
        (original-game-data (unwrap! (map-get? games game-id) (err ERR_GAME_NOT_FOUND)))
        ;; Get the original board from the game data
        (original-board (get board original-game-data))

        ;; Is it player one's turn?
        (is-player-one-turn (get is-player-one-turn original-game-data))
        ;; Get the player whose turn it currently is based on the is-player-one-turn flag
        (player-turn (if is-player-one-turn (get player-one original-game-data) (unwrap! (get player-two original-game-data) (err ERR_GAME_NOT_FOUND))))
        ;; Get the expected move based on whose turn it is (X or O?)
        (expected-move (if is-player-one-turn u1 u2))

        ;; Update the game board by placing the player's move at the specified index
        (game-board (unwrap! (replace-at? original-board move-index move) (err ERR_INVALID_MOVE)))
        ;; Check if the game has been won now with this modified board
        (is-now-winner (has-won game-board))
        ;; Merge the game data with the updated board and marking the next turn to be player two's turn
        ;; Also mark the winner if the game has been won
        (game-data (merge original-game-data {
            board: game-board,
            is-player-one-turn: (not is-player-one-turn),
            winner: (if is-now-winner (some player-turn) none)
        }))
    )

    ;; Ensure that the function is being called by the player whose turn it is
    (asserts! (is-eq player-turn contract-caller) (err ERR_NOT_YOUR_TURN))
    ;; Ensure that the move being played is the correct move based on the current turn (X or O)
    (asserts! (is-eq move expected-move) (err ERR_INVALID_MOVE))
    ;; Ensure that the move meets validity requirements
    (asserts! (validate-move original-board move-index move) (err ERR_INVALID_MOVE))

    ;; if the game has been won, transfer the (bet amount * 2 = both players bets) STX to the winner
    (if is-now-winner (try! (as-contract (stx-transfer? (* u2 (get bet-amount game-data)) tx-sender player-turn))) false)
    ;; update Elo ratings on win by passing both players and the winner to `update-elo`
    (if is-now-winner (let (
            ;; Cache player one principal for the rating update.
            (p1 (get player-one original-game-data))
            ;; Player two must exist at this point; unwrap or raise an error.
            (p2 (unwrap! (get player-two original-game-data) (err ERR_GAME_NOT_FOUND)))
        )
        (update-elo p1 p2 player-turn)
    ) true)

    ;; Update the games map with the new game data
    (map-set games game-id game-data)

    ;; Log the action of a move being made
    (print {action: "play", data: game-data})
    ;; Return the Game ID of the game
    (ok game-id)
))


(define-read-only (get-game (game-id uint))
    (map-get? games game-id)
)

(define-read-only (get-latest-game-id)
    (var-get latest-game-id)
)

(define-read-only (get-rating (who principal))
    ;; Return the stored rating or the default value if the player has not played yet.
    (default-to ELO_DEFAULT (map-get? ratings who))
)