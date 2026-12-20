/*
 * KORAIL SAFE PASS 2.0
 * 모바일 세션 자동발급 및 연결
 * STEP 38-2-C / TEST ONLY — 작업자별 초대 재발급 및 만료 관리
 */

(() => {

    'use strict';

    const API =
        'https://safepass-monitor.myeongeunyang495.workers.dev';

    // Offline QR encoder bundled from qrcode-terminal 0.12.0 vendor/QRCode.
    // Only a local module loader was added; no network or CDN is used.
    /*

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

==============================================================
This product also include the following software:
==============================================================

 QRCode for JavaScript

 Copyright (c) 2009 Kazuhiko Arase

 URL: http://www.d-project.com/

 Licensed under the MIT license:
   http://www.opensource.org/licenses/mit-license.php

 The word "QR Code" is registered trademark of 
 DENSO WAVE INCORPORATED
   http://www.denso-wave.com/qrcode/faqpatent-e.html

Located in ./vendor/QRCode
- project has been modified to work in Node and some refactoring was done for code cleanup

MIT License — QRCode for JavaScript
Copyright (c) 2009 Kazuhiko Arase
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
    */
    const LocalQR = (() => {
        const modules = {
'./QR8bitByte': function(module, require) {
var QRMode = require('./QRMode');

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function() {
		return this.data.length;
	},
	
	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {
			// not JIS ...
			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

module.exports = QR8bitByte;

},
'./QRBitBuffer': function(module, require) {
function QRBitBuffer() {
	this.buffer = [];
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},
	
	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},
	
	getLengthInBits : function() {
		return this.length;
	},
	
	putBit : function(bit) {
	
		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}
	
		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}
	
		this.length++;
	}
};

module.exports = QRBitBuffer;

},
'./QRErrorCorrectLevel': function(module, require) {
module.exports = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};


},
'./QRMaskPattern': function(module, require) {
module.exports = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};

},
'./QRMath': function(module, require) {
var QRMath = {

	glog : function(n) {
	
		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}
		
		return QRMath.LOG_TABLE[n];
	},
	
	gexp : function(n) {
	
		while (n < 0) {
			n += 255;
		}
	
		while (n >= 256) {
			n -= 255;
		}
	
		return QRMath.EXP_TABLE[n];
	},
	
	EXP_TABLE : new Array(256),
	
	LOG_TABLE : new Array(256)

};
	
for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

module.exports = QRMath;

},
'./QRMode': function(module, require) {
module.exports = {
    MODE_NUMBER :       1 << 0,
    MODE_ALPHA_NUM :    1 << 1,
    MODE_8BIT_BYTE :    1 << 2,
    MODE_KANJI :        1 << 3
};

},
'./QRPolynomial': function(module, require) {
var QRMath = require('./QRMath');

function QRPolynomial(num, shift) {
	if (num.length === undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] === 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},
	
	getLength : function() {
		return this.num.length;
	},
	
	multiply : function(e) {
	
		var num = new Array(this.getLength() + e.getLength() - 1);
	
		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}
	
		return new QRPolynomial(num, 0);
	},
	
	mod : function(e) {
	
		if (this.getLength() - e.getLength() < 0) {
			return this;
		}
	
		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );
	
		var num = new Array(this.getLength() );
		
		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}
		
		for (var x = 0; x < e.getLength(); x++) {
			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
		}
	
		// recursive call
		return new QRPolynomial(num, 0).mod(e);
	}
};

module.exports = QRPolynomial;

},
'./QRRSBlock': function(module, require) {
var QRErrorCorrectLevel = require('./QRErrorCorrectLevel');

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [

	// L
	// M
	// Q
	// H

	// 1
	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],
	
	// 2
	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	// 3
	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	// 4		
	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],
	
	// 5
	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],
	
	// 6
	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],
	
	// 7		
	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],
	
	// 8
	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],
	
	// 9
	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],
	
	// 10		
	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	// 11
	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	// 12
	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	// 13
	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	// 14
	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	// 15
	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	// 16
	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	// 17
	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	// 18
	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	// 19
	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	// 20
	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	// 21
	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	// 22
	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	// 23
	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	// 24
	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	// 25
	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	// 26
	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	// 27
	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	// 28
	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	// 29
	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	// 30
	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	// 31
	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	// 32
	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	// 33
	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	// 34
	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	// 35
	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	// 36
	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	// 37
	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	// 38
	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	// 39
	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	// 40
	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {
	
	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);
	
	if (rsBlock === undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;
	
	var list = [];
	
	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );	
		}
	}
	
	return list;
};

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
};

module.exports = QRRSBlock;

},
'./QRUtil': function(module, require) {
var QRMode = require('./QRMode');
var QRPolynomial = require('./QRPolynomial');
var QRMath = require('./QRMath');
var QRMaskPattern = require('./QRMaskPattern');

var QRUtil = {

    PATTERN_POSITION_TABLE : [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],        
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
        var d = data << 10;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
            d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );    
        }
        return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
        var d = data << 12;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
            d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );    
        }
        return (data << 12) | d;
    },

    getBCHDigit : function(data) {

        var digit = 0;

        while (data !== 0) {
            digit++;
            data >>>= 1;
        }

        return digit;
    },

    getPatternPosition : function(typeNumber) {
        return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {
        
        switch (maskPattern) {
            
        case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
        case QRMaskPattern.PATTERN001 : return i % 2 === 0;
        case QRMaskPattern.PATTERN010 : return j % 3 === 0;
        case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
        case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
        case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
        case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
        case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;

        default :
            throw new Error("bad maskPattern:" + maskPattern);
        }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

        var a = new QRPolynomial([1], 0);

        for (var i = 0; i < errorCorrectLength; i++) {
            a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
        }

        return a;
    },

    getLengthInBits : function(mode, type) {

        if (1 <= type && type < 10) {

            // 1 - 9

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 10;
            case QRMode.MODE_ALPHA_NUM  : return 9;
            case QRMode.MODE_8BIT_BYTE  : return 8;
            case QRMode.MODE_KANJI      : return 8;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 27) {

            // 10 - 26

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 12;
            case QRMode.MODE_ALPHA_NUM  : return 11;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 10;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 41) {

            // 27 - 40

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 14;
            case QRMode.MODE_ALPHA_NUM  : return 13;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 12;
            default :
                throw new Error("mode:" + mode);
            }

        } else {
            throw new Error("type:" + type);
        }
    },

    getLostPoint : function(qrCode) {
        
        var moduleCount = qrCode.getModuleCount();
        var lostPoint = 0;
        var row = 0; 
        var col = 0;

        
        // LEVEL1
        
        for (row = 0; row < moduleCount; row++) {

            for (col = 0; col < moduleCount; col++) {

                var sameCount = 0;
                var dark = qrCode.isDark(row, col);

                for (var r = -1; r <= 1; r++) {

                    if (row + r < 0 || moduleCount <= row + r) {
                        continue;
                    }

                    for (var c = -1; c <= 1; c++) {

                        if (col + c < 0 || moduleCount <= col + c) {
                            continue;
                        }

                        if (r === 0 && c === 0) {
                            continue;
                        }

                        if (dark === qrCode.isDark(row + r, col + c) ) {
                            sameCount++;
                        }
                    }
                }

                if (sameCount > 5) {
                    lostPoint += (3 + sameCount - 5);
                }
            }
        }

        // LEVEL2

        for (row = 0; row < moduleCount - 1; row++) {
            for (col = 0; col < moduleCount - 1; col++) {
                var count = 0;
                if (qrCode.isDark(row,     col    ) ) count++;
                if (qrCode.isDark(row + 1, col    ) ) count++;
                if (qrCode.isDark(row,     col + 1) ) count++;
                if (qrCode.isDark(row + 1, col + 1) ) count++;
                if (count === 0 || count === 4) {
                    lostPoint += 3;
                }
            }
        }

        // LEVEL3

        for (row = 0; row < moduleCount; row++) {
            for (col = 0; col < moduleCount - 6; col++) {
                if (qrCode.isDark(row, col) && 
                        !qrCode.isDark(row, col + 1) && 
                         qrCode.isDark(row, col + 2) && 
                         qrCode.isDark(row, col + 3) && 
                         qrCode.isDark(row, col + 4) && 
                        !qrCode.isDark(row, col + 5) && 
                         qrCode.isDark(row, col + 6) ) {
                    lostPoint += 40;
                }
            }
        }

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount - 6; row++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row + 1, col) &&
                         qrCode.isDark(row + 2, col) &&
                         qrCode.isDark(row + 3, col) &&
                         qrCode.isDark(row + 4, col) &&
                        !qrCode.isDark(row + 5, col) &&
                         qrCode.isDark(row + 6, col) ) {
                    lostPoint += 40;
                }
            }
        }

        // LEVEL4
        
        var darkCount = 0;

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount; row++) {
                if (qrCode.isDark(row, col) ) {
                    darkCount++;
                }
            }
        }
        
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;

        return lostPoint;       
    }

};

module.exports = QRUtil;

},
'./index': function(module, require) {
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of 
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------
// Modified to work in node for this project (and some refactoring)
//---------------------------------------------------------------------

var QR8bitByte = require('./QR8bitByte');
var QRUtil = require('./QRUtil');
var QRPolynomial = require('./QRPolynomial');
var QRRSBlock = require('./QRRSBlock');
var QRBitBuffer = require('./QRBitBuffer');

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = [];
}

QRCode.prototype = {
	
	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},
	
	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},
	
	make : function() {
		// Calculate automatically typeNumber if provided is < 1
		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var x = 0; x < this.dataList.length; x++) {
					var data = this.dataList[x];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},
	
	makeImpl : function(test, maskPattern) {
		
		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);
		
		for (var row = 0; row < this.moduleCount; row++) {
			
			this.modules[row] = new Array(this.moduleCount);
			
			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}
	
		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);
		
		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}
	
		if (this.dataCache === null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}
	
		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {
		
		for (var r = -1; r <= 7; r++) {
			
			if (row + r <= -1 || this.moduleCount <= row + r) continue;
			
			for (var c = -1; c <= 7; c++) {
				
				if (col + c <= -1 || this.moduleCount <= col + c) continue;
				
				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) || 
                     (0 <= c && c <= 6 && (r === 0 || r === 6) ) || 
                     (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}		
		}		
	},
	
	getBestMaskPattern : function() {
	
		var minLostPoint = 0;
		var pattern = 0;
	
		for (var i = 0; i < 8; i++) {
			
			this.makeImpl(true, i);
	
			var lostPoint = QRUtil.getLostPoint(this);
	
			if (i === 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}
	
		return pattern;
	},
	
	createMovieClip : function(target_mc, instance_name, depth) {
	
		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;
	
		this.make();

		for (var row = 0; row < this.modules.length; row++) {
			
			var y = row * cs;
			
			for (var col = 0; col < this.modules[row].length; col++) {
	
				var x = col * cs;
				var dark = this.modules[row][col];
			
				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}
		
		return qr_mc;
	},

	setupTimingPattern : function() {
		
		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] !== null) {
				continue;
			}
			this.modules[r][6] = (r % 2 === 0);
		}
	
		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] !== null) {
				continue;
			}
			this.modules[6][c] = (c % 2 === 0);
		}
	},
	
	setupPositionAdjustPattern : function() {
	
		var pos = QRUtil.getPatternPosition(this.typeNumber);
		
		for (var i = 0; i < pos.length; i++) {
		
			for (var j = 0; j < pos.length; j++) {
			
				var row = pos[i];
				var col = pos[j];
				
				if (this.modules[row][col] !== null) {
					continue;
				}
				
				for (var r = -2; r <= 2; r++) {
				
					for (var c = -2; c <= 2; c++) {
					
						if (Math.abs(r) === 2 || 
                            Math.abs(c) === 2 ||
                            (r === 0 && c === 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},
	
	setupTypeNumber : function(test) {
	
		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
        var mod;
	
		for (var i = 0; i < 18; i++) {
			mod = (!test && ( (bits >> i) & 1) === 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}
	
		for (var x = 0; x < 18; x++) {
			mod = (!test && ( (bits >> x) & 1) === 1);
			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
		}
	},
	
	setupTypeInfo : function(test, maskPattern) {
	
		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);
        var mod;
	
		// vertical		
		for (var v = 0; v < 15; v++) {
	
			mod = (!test && ( (bits >> v) & 1) === 1);
	
			if (v < 6) {
				this.modules[v][8] = mod;
			} else if (v < 8) {
				this.modules[v + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + v][8] = mod;
			}
		}
	
		// horizontal
		for (var h = 0; h < 15; h++) {
	
			mod = (!test && ( (bits >> h) & 1) === 1);
			
			if (h < 8) {
				this.modules[8][this.moduleCount - h - 1] = mod;
			} else if (h < 9) {
				this.modules[8][15 - h - 1 + 1] = mod;
			} else {
				this.modules[8][15 - h - 1] = mod;
			}
		}
	
		// fixed module
		this.modules[this.moduleCount - 8][8] = (!test);
	
	},
	
	mapData : function(data, maskPattern) {
		
		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;
		
		for (var col = this.moduleCount - 1; col > 0; col -= 2) {
	
			if (col === 6) col--;
	
			while (true) {
	
				for (var c = 0; c < 2; c++) {
					
					if (this.modules[row][col - c] === null) {
						
						var dark = false;
	
						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
						}
	
						var mask = QRUtil.getMask(maskPattern, row, col - c);
	
						if (mask) {
							dark = !dark;
						}
						
						this.modules[row][col - c] = dark;
						bitIndex--;
	
						if (bitIndex === -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}
								
				row += inc;
	
				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}
		
	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {
	
	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);
	
	var buffer = new QRBitBuffer();
	
	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	// calc num max data.
	var totalDataCount = 0;
	for (var x = 0; x < rsBlocks.length; x++) {
		totalDataCount += rsBlocks[x].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. (" + 
            buffer.getLengthInBits() + 
            ">" +  
            totalDataCount * 8 + 
            ")");
	}

	// end code
	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	// padding
	while (buffer.getLengthInBits() % 8 !== 0) {
		buffer.putBit(false);
	}

	// padding
	while (true) {
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
};

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;
	
	var maxDcCount = 0;
	var maxEcCount = 0;
	
	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);
	
	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);
		
		dcdata[r] = new Array(dcCount);
		
		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;
		
		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var x = 0; x < ecdata[r].length; x++) {
            var modIndex = x + modPoly.getLength() - ecdata[r].length;
			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}
	
	var totalCodeCount = 0;
	for (var y = 0; y < rsBlocks.length; y++) {
		totalCodeCount += rsBlocks[y].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var z = 0; z < maxDcCount; z++) {
		for (var s = 0; s < rsBlocks.length; s++) {
			if (z < dcdata[s].length) {
				data[index++] = dcdata[s][z];
			}
		}
	}

	for (var xx = 0; xx < maxEcCount; xx++) {
		for (var t = 0; t < rsBlocks.length; t++) {
			if (xx < ecdata[t].length) {
				data[index++] = ecdata[t][xx];
			}
		}
	}

	return data;

};

module.exports = QRCode;

}
        };
        const cache = Object.create(null);
        function requireLocal(id) {
            if (!Object.prototype.hasOwnProperty.call(modules, id)) {
                throw new Error('QR module not found');
            }
            if (!cache[id]) {
                const module = {exports: {}};
                cache[id] = module;
                modules[id](module, requireLocal);
            }
            return cache[id].exports;
        }
        return {Encoder: requireLocal('./index'), level: requireLocal('./QRErrorCorrectLevel').M};
    })();

    function paintInviteQR(canvas, url) {
        // The invite URL is ASCII because URL/URLSearchParams encode it.
        if (typeof url !== 'string' || !/^[\x20-\x7e]+$/.test(url)) {
            throw new Error('Invalid QR URL');
        }
        const qr = new LocalQR.Encoder(-1, LocalQR.level);
        qr.addData(url);
        qr.make();
        const n = qr.getModuleCount();
        const quiet = 4;
        const scale = 6;
        canvas.width = canvas.height = (n + quiet * 2) * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#000';
        for (let y = 0; y < n; y++) {
            for (let x = 0; x < n; x++) {
                if (qr.isDark(y, x)) ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
            }
        }
    }

    const $ = id =>
        document.getElementById(id);

    function init() {

        if ($('as-panel')) return;

        const login = $('login');

        if (!login) {

            console.warn(
                'SAFE PASS: login container not found'
            );

            return;

        }

        const panel =
            document.createElement('section');

        panel.id = 'as-panel';

        // =====================================
        // 모바일 화면 디자인
        // =====================================

        panel.innerHTML = `

            <style>

                #as-panel {

                    box-sizing:border-box;
                    background:#f1f5f9;
                    border:1px solid #cbd5e1;
                    border-radius:14px;
                    padding:16px;
                    margin:0 0 16px;
                    color:#17365d;
                    line-height:1.6;

                }

                #as-panel * {

                    box-sizing:border-box;

                }

                #as-panel [hidden] {

                    display:none!important;

                }

                #as-panel label {

                    display:block;
                    font-weight:bold;
                    margin-top:12px;

                }

                #as-panel input,
                #as-panel textarea,
                #as-panel button {

                    display:block;
                    width:100%;
                    max-width:100%;
                    font:inherit;
                    font-size:18px;
                    padding:12px;
                    border-radius:9px;
                    min-height:50px;
                    margin:6px 0;

                }

                #as-panel input,
                #as-panel textarea {

                    border:1px solid #94a3b8;
                    background:white;
                    color:#172554;

                }

                #as-panel button {

                    border:0;
                    background:#1754a1;
                    color:white;
                    font-weight:bold;
                    cursor:pointer;

                }

                #as-panel button:disabled {

                    opacity:.5;
                    cursor:default;

                }

                #as-panel .as-green {

                    background:#18764c;

                }

                #as-panel .as-muted {

                    background:#475569;

                }

                #as-panel h2 {

                    font-size:22px;
                    margin:0 0 8px;

                }

                #as-panel p {

                    margin:8px 0;
                    overflow-wrap:anywhere;

                }

            </style>

            <h2>모바일 작업 시작</h2>

            <p>
                <strong>
                    시험용 · 실제 작업 및 출입 승인 불가
                </strong>
            </p>

            <button type="button"
                    id="as-open">

                ＋ 새 시험 작업 시작

            </button>

            <button type="button"
                    id="as-drill"
                    class="as-green">

                모의훈련 시작 (3명)

            </button>

            <div id="as-editor" hidden>

                <label for="as-site">

                    시험 작업개소

                </label>

                <input id="as-site"
                       maxlength="90"
                       placeholder="예: 시험 맨홀 1번"
                       autocomplete="off">

                <label for="as-workers">

                    시험 작업자 이름 (한 줄에 한 명)

                </label>

                <textarea id="as-workers"
                          rows="4"
                          maxlength="1500"
                          placeholder="시험 작업자 1&#10;시험 작업자 2">
                </textarea>

                <p>

                    1~20명, 가명만 입력하세요.
                    전화번호는 등록하지 않습니다.

                </p>

                <label for="as-key">

                    기존 관리자 시험용 인증키

                </label>

                <input id="as-key"
                       type="password"
                       autocomplete="off"
                       autocapitalize="none"
                       spellcheck="false">

                <button type="button"
                        id="as-create">

                    세션 자동 발급 및 연결

                </button>

                <button type="button"
                        id="as-cancel"
                        class="as-muted">

                    취소

                </button>

            </div>

            <p id="as-message"
               role="status"
               aria-live="polite">

                세션 ID와 감시인 토큰을
                직접 입력하지 않아도 됩니다.

            </p>

            <button type="button"
                    id="as-retry"
                    hidden>

                발급된 세션 다시 연결

            </button>

        `;

        login.prepend(panel);

        let busy = false;

        let issued = null;
        // 초대 영역은 로그인 영역 밖에 두어 감시인 연결 후에도 유지한다.
        const invitePanel = document.createElement('section');
        invitePanel.className = 'panel';
        invitePanel.id = 'as-invite-panel';
        invitePanel.hidden = true;
        login.after(invitePanel);

        let activeEntries = [];
        let inviteStatus = null;
        let reissueBusy = false;
        let inviteClosed = false;
        const inviteRequests = new Set();

        function buildInvites(workers) {
            invitePanel.replaceChildren();
            const h = document.createElement('h2');
            h.textContent = '작업자별 초대 링크 (모의훈련)';
            const note = document.createElement('p');
            note.textContent = '각 작업자에게 본인의 링크만 전달하세요. 링크는 일회용이며 최대 10분간 유효합니다. 사용 여부는 이 화면에서 실시간 확인되지 않습니다. 실제 작업 승인용이 아닙니다.';
            const status = document.createElement('p');
            status.setAttribute('role', 'status');
            invitePanel.append(h, note, status);
            invitePanel.hidden = false;

            return {
                status,
                entries: workers.map((worker, index) => {
                    const row = document.createElement('div');
                    row.style.cssText = 'padding:12px 0;border-top:1px solid #cbd5e1;';
                    const name = document.createElement('strong');
                    name.textContent = (index + 1) + '. ' + worker.name;
                    const info = document.createElement('p');
                    info.textContent = '발급 대기';
                    const field = document.createElement('input');
                    field.type = 'text';
                    field.readOnly = true;
                    field.autocomplete = 'off';
                    field.setAttribute('aria-label', worker.name + ' 초대 링크');
                    field.hidden = true;
                    field.style.cssText = 'width:100%;box-sizing:border-box;';
                    const copy = document.createElement('button');
                    copy.type = 'button';
                    copy.className = 'full';
                    copy.textContent = '초대 링크 복사';
                    copy.hidden = true;
                    const qrButton = document.createElement('button');
                    qrButton.type = 'button';
                    qrButton.className = 'full';
                    qrButton.textContent = 'QR코드 보기';
                    qrButton.hidden = true;
                    qrButton.setAttribute('aria-expanded', 'false');

                    const qrBox = document.createElement('div');
                    qrBox.hidden = true;
                    qrBox.style.cssText = 'background:white;padding:12px;border:1px solid #cbd5e1;border-radius:10px;margin:8px 0;text-align:center;color:#172554;';
                    const canvas = document.createElement('canvas');
                    canvas.style.cssText = 'display:block;max-width:100%;height:auto;margin:0 auto;image-rendering:pixelated;';
                    canvas.setAttribute('role', 'img');
                    canvas.setAttribute('aria-label', worker.name + ' 전용 초대 QR코드');
                    const hint = document.createElement('p');
                    hint.textContent = '작업자 본인의 휴대폰 카메라로 스캔하세요. 최대 10분, 1회 사용 가능합니다.';
                    qrBox.append(canvas, hint);
                    const reissue = document.createElement('button');
                    reissue.type = 'button';
                    reissue.className = 'full';
                    reissue.textContent = '초대 링크·QR 재발급';
                    reissue.style.background = '#475569';
                    reissue.disabled = true;

                    const authBox = document.createElement('div');
                    authBox.hidden = true;
                    authBox.style.cssText = 'padding:10px;border:1px solid #94a3b8;border-radius:8px;margin:8px 0;';
                    const authNote = document.createElement('p');
                    authNote.textContent = '기존 미사용 초대 링크가 무효화됩니다. 이미 연결된 기기의 접속 권한은 해제되지 않습니다.';
                    const authInput = document.createElement('input');
                    authInput.type = 'password';
                    authInput.autocomplete = 'off';
                    authInput.setAttribute('aria-label', '관리자 시험용 인증키');
                    authInput.placeholder = '관리자 시험용 인증키';
                    const submit = document.createElement('button');
                    submit.type = 'button';
                    submit.className = 'full';
                    submit.textContent = '이 작업자만 재발급';
                    const close = document.createElement('button');
                    close.type = 'button';
                    close.className = 'full';
                    close.textContent = '취소';
                    close.style.background = '#475569';
                    authBox.append(authNote, authInput, submit, close);

                    const entry = {
                        worker, info, field, copy, qrButton, qrBox, canvas,
                        reissue, authBox, authInput, submit, close, expiresAt: 0
                    };
                    reissue.onclick = () => {
                        if (!canReissue()) return;
                        const opening = authBox.hidden;
                        closeAuthBoxes();
                        if (opening) {
                            authBox.hidden = false;
                            authInput.focus();
                        }
                    };
                    close.onclick = () => {
                        authInput.value = '';
                        authBox.hidden = true;
                    };
                    submit.onclick = () => reissueOne(entry);
                    qrButton.onclick = () => {
                        if (entry.expiresAt <= Date.now() || !field.value) {
                            expireEntry(entry);
                            return;
                        }
                        const opening = qrBox.hidden;
                        // 다른 작업자의 QR을 동시에 열어 잘못 스캔하는 것을 방지
                        for (const box of invitePanel.querySelectorAll('[data-as-qr-box]')) {
                            box.hidden = true;
                        }
                        for (const btn of invitePanel.querySelectorAll('[data-as-qr-button]')) {
                            btn.textContent = 'QR코드 보기';
                            btn.setAttribute('aria-expanded', 'false');
                        }
                        qrBox.hidden = !opening;
                        qrButton.textContent = opening ? 'QR코드 닫기' : 'QR코드 보기';
                        qrButton.setAttribute('aria-expanded', String(opening));
                    };
                    qrBox.setAttribute('data-as-qr-box', '');
                    qrButton.setAttribute('data-as-qr-button', '');

                    copy.onclick = async () => {
                        if (entry.expiresAt <= Date.now() || !field.value) {
                            expireEntry(entry);
                            return;
                        }
                        try {
                            await navigator.clipboard.writeText(field.value);
                            info.textContent = '복사 완료 · 본인에게만 전달하세요.';
                        } catch {
                            field.focus();
                            field.select();
                            info.textContent = '링크를 길게 눌러 직접 복사하세요.';
                        }
                    };
                    row.append(name, info, field, copy, qrButton, qrBox, reissue, authBox);
                    invitePanel.append(row);
                    return entry;
                })
            };
        }

        function clearEntry(entry, text) {
            entry.expiresAt = 0;
            entry.field.value = '';
            entry.field.hidden = true;
            entry.copy.hidden = true;
            entry.qrButton.hidden = true;
            entry.qrBox.hidden = true;
            entry.canvas.width = entry.canvas.height = 0;
            entry.qrButton.textContent = 'QR코드 보기';
            entry.qrButton.setAttribute('aria-expanded', 'false');
            entry.info.textContent = text;
        }

        function expireEntry(entry) {
            clearEntry(entry, '초대 링크 만료 · 재발급 가능');
            refreshInviteStatus();
        }

        let inviteExpiryTimer = null;

        function sameIssuedSession() {
            return !inviteClosed && !!issued &&
                issued.expiresAt > Date.now() &&
                $('sid') && $('sid').value.trim() === issued.sessionId;
        }

        function canReissue() {
            return sameIssuedSession() && !busy && !reissueBusy;
        }

        function closeAuthBoxes() {
            for (const entry of activeEntries) {
                entry.authInput.value = '';
                entry.authBox.hidden = true;
            }
        }

        function refreshInviteStatus() {
            if (!inviteStatus || inviteClosed) return;
            const now = Date.now();
            const count = activeEntries.filter(e => e.field.value && e.expiresAt > now).length;
            if (issued && issued.expiresAt <= now) {
                inviteStatus.textContent = '시험 세션 만료 · 새 시험 세션이 필요합니다.';
            } else if (reissueBusy) {
                inviteStatus.textContent = '선택한 작업자 초대 재발급 중...';
            } else if (busy) {
                inviteStatus.textContent = count + '/' + activeEntries.length + '명 초대 발급 중...';
            } else {
                inviteStatus.textContent = count + '/' + activeEntries.length +
                    '명 초대 표시 중 (사용 여부 미확인) · 필요 시 개별 재발급';
            }
            for (const entry of activeEntries) {
                entry.reissue.disabled = !canReissue();
                entry.submit.disabled = !canReissue();
            }
        }

        function checkExpiry() {
            if (inviteClosed) return;
            const now = Date.now();
            for (const entry of activeEntries) {
                if (entry.expiresAt && entry.expiresAt <= now) expireEntry(entry);
            }
            if (!issued || issued.expiresAt <= now) {
                for (const entry of activeEntries) clearEntry(entry, '시험 세션 만료');
                closeAuthBoxes();
                clearInterval(inviteExpiryTimer);
                inviteExpiryTimer = null;
            }
            refreshInviteStatus();
        }

        async function requestInvite(sessionId, entry, adminKey, reissuing) {
            const controller = new AbortController();
            inviteRequests.add(controller);
            const timeout = setTimeout(() => controller.abort(), 10000);
            try {
                if (inviteClosed) return false;
                const response = await fetch(
                    API + '/v3/session/' + encodeURIComponent(sessionId) + '/invite',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': 'Bearer ' + adminKey
                        },
                        body: JSON.stringify({role: 'worker', workerId: entry.worker.id}),
                        cache: 'no-store',
                        signal: controller.signal
                    }
                );
                if (response.status === 401 || response.status === 403) {
                    if (!inviteClosed) entry.info.textContent =
                        '관리자 인증 실패 · 기존 링크의 무효화는 확인되지 않았습니다.';
                    return false;
                }
                const data = await response.json();
                if (!response.ok || !data.ok ||
                    data.sessionId !== sessionId ||
                    data.role !== 'worker' ||
                    data.workerId !== entry.worker.id ||
                    !/^[a-f0-9]{64}$/.test(data.inviteCode || '') ||
                    !Number.isFinite(data.expiresAt) ||
                    data.expiresAt <= Date.now() ||
                    !issued || issued.sessionId !== sessionId ||
                    issued.expiresAt <= Date.now() ||
                    data.expiresAt > issued.expiresAt
                ) throw new Error('초대 발급 응답 확인 필요');
                if (inviteClosed) return false;

                const url = new URL('worker-v3.html', location.href);
                url.search = '';
                url.hash = new URLSearchParams({
                    sid: sessionId, code: data.inviteCode
                }).toString();
                entry.field.value = url.href;
                entry.expiresAt = data.expiresAt;
                entry.info.textContent = (reissuing ? '재발급 완료' : '발급 완료') +
                    ' · 만료 ' + new Date(data.expiresAt).toLocaleTimeString('ko-KR');
                entry.field.hidden = false;
                entry.copy.hidden = false;
                try {
                    paintInviteQR(entry.canvas, url.href);
                    entry.qrButton.hidden = false;
                } catch {
                    entry.canvas.width = entry.canvas.height = 0;
                    entry.qrButton.hidden = true;
                    entry.info.textContent += ' · QR 생성 실패, 링크 복사 사용';
                }
                return true;
            } catch {
                if (!inviteClosed) entry.info.textContent = reissuing
                    ? '재발급 결과 불명확 · 이전 링크의 무효화는 확인되지 않았습니다. 관리자 확인 필요.'
                    : '발급 실패 또는 응답 불명확 · 관리자 확인 필요';
                return false;
            } finally {
                adminKey = '';
                clearTimeout(timeout);
                inviteRequests.delete(controller);
            }
        }

        async function issueWorkerInvites(sessionId, workers, adminKey) {
            if (inviteClosed) return;
            if (inviteExpiryTimer !== null) clearInterval(inviteExpiryTimer);
            const {status, entries} = buildInvites(workers);
            activeEntries = entries;
            inviteStatus = status;
            inviteExpiryTimer = setInterval(checkExpiry, 1000);
            refreshInviteStatus();
            for (const entry of entries) {
                if (inviteClosed) break;
                await requestInvite(sessionId, entry, adminKey, false);
                refreshInviteStatus();
            }
            adminKey = '';
        }

        async function reissueOne(entry) {
            if (!canReissue() || !activeEntries.includes(entry)) return;
            let key = entry.authInput.value.trim();
            entry.authInput.value = '';
            if (!key) {
                entry.info.textContent = '관리자 인증키를 입력하세요.';
                entry.authInput.focus();
                return;
            }
            if (!confirm(entry.worker.name + '의 초대 링크·QR만 재발급하시겠습니까? ' +
                '기존 미사용 링크는 무효화됩니다. 이미 연결된 기기의 토큰은 유지됩니다.')) {
                key = '';
                return;
            }
            const sessionId = issued.sessionId;
            reissueBusy = true;
            closeAuthBoxes();
            clearEntry(entry, '재발급 중...');
            refreshInviteStatus();
            try {
                await requestInvite(sessionId, entry, key, true);
            } finally {
                key = '';
                reissueBusy = false;
                if (!inviteClosed) checkExpiry();
            }
        }

        // =====================================
        // 1. 상태 메시지
        // =====================================

        function message(text, error = false) {

            $('as-message').textContent = text;

            $('as-message').style.color =

                error

                    ? '#b91c1c'

                    : '#17365d';

        }

        // =====================================
        // 2. 버튼 상태 관리
        // =====================================

        function controls() {

            for (const id of [

                'as-open',
                'as-drill',
                'as-create',
                'as-cancel',
                'as-site',
                'as-workers',
                'as-key'

            ]) {

                $(id).disabled =

                    busy ||

                    (

                        Boolean(issued) &&

                        [

                            'as-open',
                            'as-drill',
                            'as-create'

                        ].includes(id)

                    );

            }

            $('as-retry').hidden = !issued;

            $('as-retry').disabled = busy;
            refreshInviteStatus();

        }

        // =====================================
        // 3. 신규 작업 및 모의훈련 시작
        // =====================================

        function open(drill) {

            if (busy || issued) return;

            $('as-editor').hidden = false;

            $('as-site').value =

                drill

                    ? '모의훈련 작업개소'

                    : '시험 작업개소';

            $('as-workers').value =

                drill

                    ? '시험 작업자 1\n시험 작업자 2\n시험 작업자 3'

                    : '시험 작업자 1';

            $('as-key').value = '';

            message(

                '시험 정보를 확인하고 ' +

                '관리자 인증키를 입력하세요.'

            );

            $('as-key').focus();

        }

        // =====================================
        // 4. 감시인 화면 자동 연결
        // =====================================

        function connectIssued() {

            if (!issued) return;

            if (issued.expiresAt <= Date.now()) {

                issued = null;

                controls();

                message(

                    '세션이 만료되었습니다. ' +

                    '새 시험 작업을 시작하세요.',

                    true

                );

                return;

            }

            const sid = $('sid');

            const tok = $('tok');

            const connect = $('connect');

            if (

                !sid ||

                !tok ||

                !connect ||

                typeof connect.click !== 'function' ||

                !('value' in sid) ||

                !('value' in tok)

            ) {

                message(

                    '세션은 발급되었지만 기존 로그인 화면의 ' +

                    '자동 연결 요소를 찾지 못했습니다. ' +

                    '새로 발급하지 말고 화면 구조를 확인하세요.',

                    true

                );

                return;

            }

            // 세션 ID 및 감시인 토큰 자동 입력

            sid.value = issued.sessionId;

            tok.value = issued.monitorToken;

            message(

                '세션 발급 완료. ' +

                '기존 감시인 화면에 연결을 요청합니다.'

            );

            // 기존 접속 버튼 자동 실행

            connect.click();

        }

        // =====================================
        // 5. 버튼 연결
        // =====================================

        $('as-open').onclick =

            () => open(false);

        $('as-drill').onclick =

            () => open(true);

        $('as-cancel').onclick = () => {

            if (busy) return;

            $('as-key').value = '';

            $('as-editor').hidden = true;

        };

        $('as-retry').onclick =
            connectIssued;

        // =====================================
        // 6. 서버 세션 자동 발급
        // =====================================

        $('as-create').onclick = async () => {

            if (busy || issued) return;

            const site =
                $('as-site').value.trim();

            const names =
                $('as-workers').value

                    .split(/\r?\n/)

                    .map(x => x.trim())

                    .filter(Boolean);

            let key =
                $('as-key').value.trim();

            // 필수 입력사항 확인

            if (

                !site ||

                !names.length ||

                names.length > 20 ||

                names.some(x => x.length > 60) ||

                !key

            ) {

                message(

                    '시험 작업개소, ' +

                    '작업자 1~20명(각 60자 이하), ' +

                    '관리자 인증키를 확인하세요.',

                    true

                );

                return;

            }

            if (!confirm(

                '모의시험용 세션을 발급하시겠습니까? ' +

                '실제 작업에는 사용하지 마세요.'

            )) return;

            busy = true;

            controls();

            // 관리자 인증키 화면에서 제거

            $('as-key').value = '';

            message('시험 세션 발급 중...');

            const controller =
                new AbortController();

            const timer = setTimeout(

                () => controller.abort(),

                15000

            );

            try {

                const response = await fetch(

                    API + '/v3/session/create',

                    {

                        method:'POST',

                        headers:{

                            'Content-Type':
                                'application/json',

                            'Authorization':
                                'Bearer ' + key

                        },

                        body:JSON.stringify({

                            site:'[TEST] ' + site,

                            workers:names.map(

                                name => ({

                                    name,

                                    role:'작업원',

                                    phone:''

                                })

                            )

                        }),

                        cache:'no-store',

                        signal:controller.signal

                    }

                );

                // 관리자 인증 확인

                if (

                    response.status === 401 ||

                    response.status === 403

                ) {

                    throw new Error(

                        '관리자 인증키 또는 ' +

                        '접속 권한을 확인하세요.'

                    );

                }

                const data =
                    await response.json();

                if (!response.ok || !data.ok) {

                    throw new Error(

                        '서버가 세션 발급 성공을 ' +

                        '확인하지 못했습니다.'

                    );

                }

                // 발급정보 검증

                if (

                    !/^[a-f0-9-]{36}$/i.test(

                        data.sessionId || ''

                    ) ||

                    !/^[a-f0-9]{64}$/i.test(

                        data.monitorToken || ''

                    ) ||

                    !Number.isFinite(data.expiresAt) ||

                    data.expiresAt <= Date.now()

                ) {

                    throw new Error(

                        '서버 발급정보 형식 또는 ' +

                        '만료시간을 확인해야 합니다.'

                    );

                }

                // 발급된 세션 정보 보관
                // 현재 페이지 메모리에만 보관

                issued = {

                    sessionId:data.sessionId,

                    monitorToken:data.monitorToken,

                    expiresAt:data.expiresAt

                };

                $('as-editor').hidden = true;

                // 감시인 화면 자동 연결 (초대 발급 실패와 독립)
                clearTimeout(timer);
                connectIssued();

                // 서버가 생성한 작업자 ID만 사용한다. 실제 작업자 토큰은 사용하지 않는다.
                const workers = Array.isArray(data.workers) ? data.workers : [];
                if (workers.length !== names.length ||
                    workers.some(w => !w || typeof w.name !== 'string' ||
                        !/^[a-f0-9-]{36}$/i.test(w.id || '')) ||
                    new Set(workers.map(w => w.id)).size !== workers.length) {
                    invitePanel.hidden = false;
                    invitePanel.textContent = '작업자 ID 정보가 일치하지 않아 초대 링크를 발급하지 않았습니다. 기존 감시인 연결은 유지됩니다.';
                } else {
                    await issueWorkerInvites(
                        issued.sessionId,
                        workers.map(w => ({id: w.id, name: w.name})),
                        key
                    );
                }

            } catch (e) {

                message(

                    (

                        e.name === 'AbortError'

                            ? '응답 시간이 초과되었습니다.'

                            : e.message

                    ) +

                    '\n발급 결과가 불명확하면 ' +

                    '반복 발급하지 말고 ' +

                    '서버 상태를 먼저 확인하세요.',

                    true

                );

            } finally {

                key = '';

                clearTimeout(timer);

                busy = false;

                controls();

            }

        };

        // =====================================
        // 7. 관리자 인증키 보호
        // =====================================

        window.addEventListener(

            'pagehide',

            () => {

                $('as-key').value = '';
                inviteClosed = true;
                for (const controller of inviteRequests) controller.abort();
                if (inviteExpiryTimer !== null) clearInterval(inviteExpiryTimer);
                inviteExpiryTimer = null;
                closeAuthBoxes();
                for (const entry of activeEntries) clearEntry(entry, '페이지 종료');
                activeEntries = [];
                inviteStatus = null;
                for (const input of invitePanel.querySelectorAll('input')) input.value = '';
                for (const canvas of invitePanel.querySelectorAll('canvas')) canvas.width = canvas.height = 0;
                invitePanel.replaceChildren();
                invitePanel.hidden = true;

            }

        );

        controls();

    }

    // =====================================
    // 8. 화면 로딩 후 기능 실행
    // =====================================

    if (document.readyState === 'loading') {

        document.addEventListener(

            'DOMContentLoaded',

            init,

            {once:true}

        );

    } else {

        init();

    }

})();



