# Freight Rate Calculator

Which load leaves more money per hour once you include empty miles and waiting time? Compare two U.S. freight offers for the same truck and work out what to ask the broker for each one.

**[Download the calculator](https://github.com/yusufkhoja737/freight-rate-calculator/archive/refs/heads/main.zip)** · [Calculation logic](calculator.js) · [Tests](calculator.test.js) · [MIT license](LICENSE)

Unzip the download and open `index.html` in a modern browser. Keep the files together. There are no dependencies to install, accounts to create or external services to connect. The calculator works offline.

## Example from a dispatch desk

Suppose a truck near Dayton has two offers. Atlanta pays more per mile, but the delivery window keeps the truck committed for 21 hours. Nashville takes 11 hours. All sample rates, distances and times are fictional.

|                              | A · Atlanta | B · Nashville |
|:-----------------------------|------------:|--------------:|
| Gross pay                    | $1,850.00   | $1,200.00     |
| Loaded + empty miles         | 470 + 60    | 330 + 25      |
| Trip time including waits    | 21 h        | 11 h          |
| Tolls and extras             | $35.00      | $15.00        |
| Gross per total mile         | **$3.49**   | $3.38         |
| Total listed costs           | $883.00     | $583.00       |
| Estimated profit per trip    | **$967.00** | $617.00       |
| Estimated profit per hour    | $46.05      | **$56.09**    |
| Quote for $50 profit per hour | $1,933.00   | $1,133.00     |

Atlanta earns $350 more over the trip. Nashville earns $10.04 more per hour at the displayed rates. Whether the shorter trip works out better also depends on the next load. Change Atlanta's trip time from 21 hours to 17 to see the ranking reverse.

## Using your own numbers

1. Replace the sample offers. Include confirmed surcharges in gross pay and count any empty miles you expect to drive for each job.
2. Enter the hours until the truck is available again. Include loading, layovers and breaks. Use decimal hours, so 90 minutes is 1.5.
3. Adjust the shared truck costs. The example uses $3.90 per US gallon, 6.5 MPG, $0.65 per mile for driver pay and $0.35 per mile for other costs. Both mileage costs apply to all miles. Enter zero for costs you do not incur.
4. Set your profit target per hour. Read the **minimum quote** for each load. A zero target gives break-even revenue.
5. **Copy summary** puts the comparison on your clipboard, including pay and expenses. Review it before sharing. **Reset** restores the sample inputs.

The app sends no inputs over the network and does not save load history. Use invented information when sharing examples or reporting bugs.

## Formulas and limits

| Output | Calculation |
|:--|:--|
| Total miles | Loaded miles + empty miles |
| Loaded RPM | Gross pay ÷ loaded miles |
| All-mile RPM | Gross pay ÷ total miles |
| Fuel expense | Total miles ÷ MPG × diesel price |
| Total costs | Fuel + driver pay + other mileage costs + tolls and extras |
| Estimated profit | Gross pay − total costs |
| Profit margin | 100 × profit ÷ gross pay, undefined if gross pay is zero |
| Profit per hour | Estimated profit ÷ total trip hours |
| Minimum quote | Total costs + target hourly profit × total trip hours, rounded up to the next cent when needed |

Each of the three mileage-based expenses is rounded to cents before addition. Hourly comparisons use the displayed cent values. Negative values indicate a loss. Enter costs in USD and distance in miles. Use a decimal point and omit currency symbols and thousands separators. Diesel and per-mile costs accept three decimals. Other numbers accept two.

These are trip estimates. Taxes, fixed costs, return loads and unpaid repositioning are only reflected if you account for them in the inputs. For a driver paid only on loaded miles, set the shared driver rate to zero and include their total pay in each load's extras.

## Development

The calculation module runs in a browser or in Node.js. For Node.js 18 or later, run `node --test calculator.test.js` from the project directory.

```js
const { calculate } = require('./calculator.js');
const load = { gross: 1200, loaded: 330, empty: 25, hours: 11, extras: 15 };
const costs = { diesel: 3.90, mpg: 6.5, driver: 0.65, overhead: 0.35, target: 50 };
const result = calculate(load, costs);
console.log(result.hourly / 100); // 56.09 USD per hour
console.log(result.quote / 100);  // 1133 USD
```

Inputs use dollars. Monetary outputs use integer cents, including RPM and hourly profit. Margin is a percentage or `null`. Invalid inputs throw a `RangeError`.

## Contributing

Issues and pull requests are welcome. For a calculation change, include a small synthetic load, the expected result worked out by hand, and a regression test. For a layout change, check both a narrow phone screen and a desktop browser. Never attach real rate confirmations, customer details or driver records.

Released under the [MIT license](LICENSE).
