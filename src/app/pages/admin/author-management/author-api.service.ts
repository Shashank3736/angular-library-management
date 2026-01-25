import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

export interface Author {
    id: number;
    name: string;
    email: string;
    book?: any[];
    bookCount?: number;
}

export interface PageRequest {
    page: number;
    size: number;
    sort?: string;
    direction?: string;
}

export interface PageResult<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
    first: boolean;
    last: boolean;
    empty: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class AuthorApiService {
    private apiUrl = `${environment.apiBaseUrl}/authors`;

    constructor(private http: HttpClient) { }

    /**
     * Get all authors with pagination
     */
    getAllAuthors(pageRequest: PageRequest): Observable<PageResult<Author>> {
        let params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString());

        if (pageRequest.sort) {
            params = params.set('sortBy', pageRequest.sort);
        }
        if (pageRequest.direction) {
            params = params.set('direction', pageRequest.direction);
        }

        return this.http.get<any>(`${this.apiUrl}`, { params }).pipe(
            map(response => response.data)
        );
    }

    /**
     * Search authors by name
     */
    searchAuthors(name: string, pageRequest: PageRequest): Observable<PageResult<Author>> {
        let params = new HttpParams()
            .set('name', name)
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString());

        return this.http.get<any>(`${this.apiUrl}/search`, { params }).pipe(
            map(response => response.data)
        );
    }

    /**
     * Get author by ID
     */
    getAuthorById(id: number): Observable<Author> {
        return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
            map(response => response.data)
        );
    }

    /**
     * Get author by email
     */
    getAuthorByEmail(email: string): Observable<Author> {
        return this.http.get<any>(`${this.apiUrl}/email/${email}`).pipe(
            map(response => response.data)
        );
    }

    /**
     * Check if email exists
     */
    checkEmail(email: string): Observable<boolean> {
        return this.http.get<any>(`${this.apiUrl}/check-email`, {
            params: new HttpParams().set('email', email)
        }).pipe(
            map(response => response.data)
        );
    }

    /**
     * Add a new author
     */
    addAuthor(authorData: { name: string; email: string }): Observable<Author> {
        return this.http.post<any>(`${this.apiUrl}/register`, authorData).pipe(
            map(response => response.data)
        );
    }

    /**
     * Update an existing author
     */
    updateAuthor(id: number, authorData: { name: string; email: string }): Observable<Author> {
        return this.http.put<any>(`${this.apiUrl}/${id}`, authorData).pipe(
            map(response => response.data)
        );
    }

    /**
     * Delete an author
     */
    deleteAuthor(id: number): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/${id}`);
    }
}
