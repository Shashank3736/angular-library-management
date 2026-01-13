import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
    selector: 'app-borrowed-books',
    imports: [RouterLink],
    templateUrl: './borrowed-books.html',
    styleUrl: './borrowed-books.css',
})
export class BorrowedBooks {
    // Placeholder: Future implementation will include
    // - View borrowed books
    // - Filter by date
    // - Filter by category
    // - Filter by member name
    // - Implement pagination
}
