declare const NODE_ENV: 'development' | 'production'
declare const DEVELOPMENT: boolean
declare const PRODUCTION: boolean

/**
 * Interface for classes with `new` operator and static properties/methods
 */
// export interface Class<T> {
//   // new MyClass(...args) ==> T
//   new(...args: any[]): T;
//   // Other static properties/operations
//   [property: string]: any;
// }

/**
 * Interface for constructor functions without `new` operator.
 *
 * @example
 * ```ts
 * function Foo(x) {
 *   if (!(this instanceof Foo)) { return new Foo(x); }
 *   this.x = x;
 * }
 * ```
 */
// export interface ConstructorFunction<T> {
//   (...args: any[]): T
// }

/**
 * Constructor type - class or function
 */
// export type Constructor<T> = Class<T> | ConstructorFunction<T>

/**
 * Objects with open properties
 */
// export interface AnyObject {
//   [property: string]: any
// }

/**
 * An extension of the built-in Partial<T> type which allows partial values
 * in deeply nested properties too.
 */
export type DeepPartial<T> =
  | Partial<T> // handle free-form properties, e.g. DeepPartial<AnyObject>
  | { [P in keyof T]?: DeepPartial<T[P]> }

/**
 * Type alias for strongly or weakly typed objects of T
 */
export type DataObject<T extends object> = T | DeepPartial<T>

/**
 * Type alias for Node.js options object
 */
export type Options = AnyObject

/**
 * Type alias for Node.js callback functions
 */
export type Callback<T> = (err: Error | string | null | undefined, result?: T) => void

export interface KeyValue {
  [index: string]: any
}

export type ValueOf<T> = T[keyof T]

export interface Dict<T = any> {
  [key: string]: T
  [key: number]: T
}
