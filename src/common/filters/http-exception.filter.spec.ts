import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  BadRequestException,
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ArgumentsHost } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { HttpExceptionFilter } from './http-exception.filter';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let response: {
    status: jest.Mock;
    send: jest.Mock;
  };
  let host: ArgumentsHost;

  beforeEach(() => {
    filter = new HttpExceptionFilter();

    response = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
    };

    host = {
      switchToHttp: jest.fn().mockReturnValue({
        getResponse: jest.fn().mockReturnValue(response),
      }),
    } as unknown as ArgumentsHost;
  });

  it('should return a standardized response for an unknown exception', () => {
    filter.catch(new Error('Sensitive internal details'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 500,
      message: 'Internal server error',
    });
  });

  it('should return a string response from an HttpException', () => {
    const exception = new HttpException('Invalid request', 400);

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 400,
      message: 'Invalid request',
    });
  });

  it('should return a string message from an object response', () => {
    const exception = new HttpException(
      { message: 'Resource not found' },
      404,
    );

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 404,
      message: 'Resource not found',
    });
  });

  it('should join validation messages when the message is an array', () => {
    const exception = new BadRequestException({
      message: ['Name is required', 'Email is invalid'],
    });

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 400,
      message: 'Name is required, Email is invalid',
    });
  });

  it('should use the default message when an object has no message property', () => {
    const exception = new HttpException({ error: 'Not Found' }, 404);

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 404,
      message: 'An unexpected error occurred',
    });
  });

  it('should use the default message when the response message is not a string or array', () => {
    const exception = new HttpException({ message: 123 }, 400);

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 400,
      message: 'An unexpected error occurred',
    });
  });

  it('should use the default message for a null exception response', () => {
    const exception = new HttpException(null as unknown as string, 418);

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(418);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 418,
      message: 'An unexpected error occurred',
    });
  });

  it('should preserve an explicit message for an internal server exception', () => {
    const exception = new InternalServerErrorException(
      'Database unavailable',
    );

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.send).toHaveBeenCalledWith({
      status: 'ERROR',
      statusCode: 500,
      message: 'Database unavailable',
    });
  });
});

